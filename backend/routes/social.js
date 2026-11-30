const express = require("express");
const { Router } = express;
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const {
  inovator_secret_token,
  investor_secret_token,
  freelancer_secret_token,
  google_client_id,
} = require("../config");
const { getIo } = require("../socket");
const {
  FollowModel,
  LikeModel,
  CommentModel,
  SavedModel,
  IdeaModel,
  ChatMessageModel,
  JoinRequestModel,
  TeamGroupModel,
  TeamMessageModel,
  InovatorModel,
  InvestorModel,
  FreelancerModel,
} = require("../db");
const { isValidObjectId, findUsersMap } = require("../utils/helpers");

const socialRouter = Router();
const googleClient = google_client_id ? new OAuth2Client(google_client_id) : null;

const ROLE_META = {
  inovator: { Model: InovatorModel, secret: inovator_secret_token },
  investor: { Model: InvestorModel, secret: investor_secret_token },
  freelancer: { Model: FreelancerModel, secret: freelancer_secret_token },
};

socialRouter.get("/auth/google-config", (req, res) => {
  res.json({
    enabled: Boolean(google_client_id),
    clientId: google_client_id || "",
  });
});

socialRouter.post("/auth/google", async (req, res) => {
  const credential = String(req.body?.credential || "").trim();
  const role = String(req.body?.role || "inovator").trim().toLowerCase();
  const roleEntry = ROLE_META[role];

  if (!googleClient || !google_client_id) {
    return res.status(503).json({
      message: "Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID in backend/.env).",
    });
  }
  if (!roleEntry) {
    return res.status(400).json({ message: "Valid role is required" });
  }
  if (!credential) {
    return res.status(400).json({ message: "Google credential token is required" });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: google_client_id,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) {
      return res.status(400).json({ message: "Google account email missing" });
    }
    if (payload.email_verified === false) {
      return res.status(401).json({ message: "Google email is not verified" });
    }

    const email = String(payload.email).trim().toLowerCase();
    const googleId = String(payload.sub || "");
    const firstname = String(payload.given_name || payload.name || "Member").trim();
    const lastname = String(payload.family_name || "").trim();
    const picture = String(payload.picture || "").trim();

    let user = await roleEntry.Model.findOne({ email });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await roleEntry.Model.create({
        email,
        firstname,
        lastname,
        googleId,
        avatar: picture,
        password: "",
      });
    } else {
      let dirty = false;
      if (!user.googleId && googleId) {
        user.googleId = googleId;
        dirty = true;
      }
      if (!user.avatar && picture) {
        user.avatar = picture;
        dirty = true;
      }
      if (!user.firstname && firstname) {
        user.firstname = firstname;
        dirty = true;
      }
      if (dirty) await user.save();
    }

    const token = jwt.sign({ id: user._id }, roleEntry.secret, {
      expiresIn: "7d",
    });

    return res.json({ token, role, isNewUser });
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Invalid Google credential", error: err.message });
  }
});

// Generic auth: try the three role tokens and set req.user = { id, role }
function genericAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token =
    req.headers.authtoken ||
    (authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "");
  if (!token) return res.status(401).json({ message: "Token not found" });
  const tries = [
    { secret: inovator_secret_token, role: "inovator" },
    { secret: investor_secret_token, role: "investor" },
    { secret: freelancer_secret_token, role: "freelancer" },
  ];
  for (const t of tries) {
    if (!t.secret) continue;
    try {
      const decoded = jwt.verify(token, t.secret);
      req.user = { id: decoded.id, role: t.role };
      return next();
    } catch (err) {
      // ignore and try next
    }
  }
  return res.status(403).json({ message: "Invalid token" });
}

socialRouter.get("/me", genericAuth, async (req, res) => {
  const userId = req.user.id;
  try {
    const [follows, likes, saves, joins] = await Promise.all([
      FollowModel.find({ followerId: userId }).select("followingId").lean(),
      LikeModel.find({ userId }).select("ideaId").lean(),
      SavedModel.find({ userId }).select("ideaId").lean(),
      JoinRequestModel.find({
        my_id: userId,
        status: { $ne: "declined" },
      })
        .select("idea_id")
        .lean(),
    ]);
    res.json({
      userId,
      role: req.user.role,
      followingIds: [...new Set(follows.map((f) => String(f.followingId)))],
      likedIds: [...new Set(likes.map((l) => String(l.ideaId)))],
      savedIds: [...new Set(saves.map((s) => String(s.ideaId)))],
      joinedIds: [...new Set(joins.map((j) => String(j.idea_id)))],
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/follow", genericAuth, async (req, res) => {
  const followerId = req.user.id;
  const targetId = req.body?.targetId;
  if (!isValidObjectId(targetId)) {
    return res.status(400).json({ message: "Valid targetId required" });
  }
  if (String(targetId) === String(followerId)) {
    return res.status(400).json({ message: "Cannot follow yourself" });
  }
  try {
    const exists = await FollowModel.findOne({
      followerId,
      followingId: targetId,
    });
    if (!exists) {
      await FollowModel.create({ followerId, followingId: targetId });
    }
    const io = getIo();
    if (io) {
      io.to(String(targetId)).emit("follow_update", {
        followerId,
        action: "follow",
      });
    }
    res.json({ message: "Followed" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.delete("/follow", genericAuth, async (req, res) => {
  const followerId = req.user.id;
  const targetId = req.body?.targetId || req.query?.targetId;
  if (!isValidObjectId(targetId)) {
    return res.status(400).json({ message: "Valid targetId required" });
  }
  try {
    await FollowModel.deleteMany({ followerId, followingId: targetId });
    const io = getIo();
    if (io) {
      io.to(String(targetId)).emit("follow_update", {
        followerId,
        action: "unfollow",
      });
    }
    res.json({ message: "Unfollowed" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/ideas/:id/like", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  try {
    const idea = await IdeaModel.findById(ideaId);
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    const exists = await LikeModel.findOne({ userId, ideaId });
    if (!exists) await LikeModel.create({ userId, ideaId });
    const ownerId = idea.inovatorId;
    const io = getIo();
    if (io && ownerId) {
      io.to(String(ownerId)).emit("like_update", { ideaId, userId });
    }
    res.json({ message: "Liked" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.delete("/ideas/:id/like", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  try {
    await LikeModel.deleteMany({ userId, ideaId });
    const idea = await IdeaModel.findById(ideaId);
    const ownerId = idea?.inovatorId;
    const io = getIo();
    if (io && ownerId) {
      io.to(String(ownerId)).emit("like_update", {
        ideaId,
        userId,
        removed: true,
      });
    }
    res.json({ message: "Unliked" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/ideas/:id/comments", genericAuth, async (req, res) => {
  const ideaId = req.params.id;
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  try {
    const comments = await CommentModel.find({ ideaId })
      .sort({ createdAt: -1 })
      .lean();
    const userMap = await findUsersMap(comments.map((c) => c.userId));
    const enriched = comments.map((c) => {
      const authorInfo = userMap.get(String(c.userId));
      return {
        ...c,
        author: authorInfo?.name || "User",
        authorAvatar: authorInfo?.avatar || "",
      };
    });
    res.json({ comments: enriched });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/ideas/:id/comment", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  const text = String(req.body?.text || "").trim();
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  if (!text) return res.status(400).json({ message: "text required" });
  try {
    const idea = await IdeaModel.findById(ideaId);
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    const created = await CommentModel.create({ userId, ideaId, text });
    const ownerId = idea.inovatorId;
    const io = getIo();
    if (io && ownerId) {
      io.to(String(ownerId)).emit("comment_added", {
        ideaId,
        comment: created,
      });
    }
    res.json({ message: "Comment added", comment: created });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/ideas/:id/save", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  try {
    const idea = await IdeaModel.findById(ideaId);
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    const exists = await SavedModel.findOne({ userId, ideaId });
    if (exists) {
      await SavedModel.deleteMany({ userId, ideaId });
      return res.json({ message: "Unsaved", saved: false });
    }
    await SavedModel.create({ userId, ideaId });
    const ownerId = idea.inovatorId;
    const io = getIo();
    if (io && ownerId) {
      io.to(String(ownerId)).emit("save_update", { ideaId, userId });
    }
    res.json({ message: "Saved", saved: true });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.delete("/ideas/:id/save", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  if (!isValidObjectId(ideaId)) {
    return res.status(400).json({ message: "Invalid idea id" });
  }
  try {
    await SavedModel.deleteMany({ userId, ideaId });
    res.json({ message: "Unsaved", saved: false });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/conversations", genericAuth, async (req, res) => {
  const userId = String(req.user.id);
  try {
    const messages = await ChatMessageModel.find({
      $or: [{ from: userId }, { to: userId }],
    })
      .sort({ createdAt: -1 })
      .lean();

    const latestByPeer = new Map();
    const unreadByPeer = new Map();
    for (const msg of messages) {
      const fromId = String(msg.from);
      const toId = String(msg.to);
      const peerId = fromId === userId ? toId : fromId;
      if (!isValidObjectId(peerId) || peerId === userId) continue;
      if (!latestByPeer.has(peerId)) {
        latestByPeer.set(peerId, msg);
      }
      // Only count unread incoming messages sent TO the current user
      if (toId === userId && msg.read === false) {
        unreadByPeer.set(peerId, (unreadByPeer.get(peerId) || 0) + 1);
      }
    }

    const peerIds = Array.from(latestByPeer.keys());
    const userMap = await findUsersMap(peerIds);

    let totalUnread = 0;
    const conversations = peerIds
      .map((peerId) => {
        const msg = latestByPeer.get(peerId);
        const unreadCount = unreadByPeer.get(peerId) || 0;
        totalUnread += unreadCount;
        const user = userMap.get(peerId) || {
          _id: peerId,
          firstname: "Member",
          lastname: "",
          role: "member",
        };
        return {
          user,
          lastMessage: msg.message,
          lastFrom: String(msg.from),
          lastAt: msg.createdAt,
          unreadCount,
        };
      })
      .sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));

    res.json({ conversations, totalUnread });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/messages/:peerId", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const peerId = req.params.peerId;
  if (!isValidObjectId(peerId)) {
    return res.status(400).json({ message: "Invalid peerId" });
  }
  try {
    await ChatMessageModel.updateMany(
      { from: peerId, to: userId, read: false },
      { $set: { read: true } },
    );
    const messages = await ChatMessageModel.find({
      $or: [
        { from: userId, to: peerId },
        { from: peerId, to: userId },
      ],
    })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ messages });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/teams", genericAuth, async (req, res) => {
  const userId = String(req.user.id);
  try {
    const groups = await TeamGroupModel.find({
      $or: [{ ownerId: userId }, { "members.userId": userId }],
    })
      .sort({ updatedAt: -1 })
      .lean();

    if (!groups.length) {
      return res.json({ teams: [] });
    }

    const groupIds = groups.map((g) => g._id);
    const ideaIds = groups.map((g) => g.ideaId).filter(Boolean);
    const allMemberIds = groups.flatMap((g) => [
      g.ownerId,
      ...(g.members || []).map((m) => m.userId),
    ]);

    const [ideas, userMap, recentMsgs] = await Promise.all([
      ideaIds.length
        ? IdeaModel.find({ _id: { $in: ideaIds } }).select("title").lean()
        : [],
      findUsersMap(allMemberIds),
      TeamMessageModel.aggregate([
        { $match: { groupId: { $in: groupIds } } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$groupId",
            lastMessage: { $first: "$message" },
            lastAt: { $first: "$createdAt" },
            lastSenderName: { $first: "$senderName" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const ideaMap = new Map(ideas.map((i) => [String(i._id), i.title]));
    const msgMap = new Map(recentMsgs.map((m) => [String(m._id), m]));

    const teams = groups.map((g) => {
      const msgStats = msgMap.get(String(g._id));
      const enrichedMembers = (g.members || []).map((m) => {
        const info = userMap.get(String(m.userId));
        return {
          userId: String(m.userId),
          name: info?.name || m.name || "Member",
          role: info?.role || m.role || "member",
          avatar: info?.avatar || "",
          isOwner: String(m.userId) === String(g.ownerId),
        };
      });
      return {
        _id: String(g._id),
        name: g.name,
        ideaId: String(g.ideaId),
        ideaTitle: ideaMap.get(String(g.ideaId)) || g.name,
        ownerId: String(g.ownerId),
        isOwner: String(g.ownerId) === userId,
        members: enrichedMembers,
        lastMessage: msgStats?.lastMessage || "",
        lastSenderName: msgStats?.lastSenderName || "",
        lastAt: msgStats?.lastAt || g.updatedAt || g.createdAt,
        messageCount: msgStats?.count || 0,
      };
    });

    res.json({ teams });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/teams/:groupId/messages", genericAuth, async (req, res) => {
  const userId = String(req.user.id);
  const { groupId } = req.params;
  if (!isValidObjectId(groupId)) {
    return res.status(400).json({ message: "Invalid group id" });
  }
  try {
    const group = await TeamGroupModel.findById(groupId).lean();
    if (!group) {
      return res.status(404).json({ message: "Team group not found" });
    }
    const isMember =
      String(group.ownerId) === userId ||
      (group.members || []).some((m) => String(m.userId) === userId);
    if (!isMember) {
      return res.status(403).json({ message: "You are not a member of this team" });
    }
    const messages = await TeamMessageModel.find({ groupId })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ messages });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/teams/:groupId/messages", genericAuth, async (req, res) => {
  const userId = String(req.user.id);
  const { groupId } = req.params;
  const text = String(req.body?.message || "").trim();
  if (!isValidObjectId(groupId)) {
    return res.status(400).json({ message: "Invalid group id" });
  }
  if (!text) {
    return res.status(400).json({ message: "Message cannot be empty" });
  }
  try {
    const group = await TeamGroupModel.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Team group not found" });
    }
    const isMember =
      String(group.ownerId) === userId ||
      group.members.some((m) => String(m.userId) === userId);
    if (!isMember) {
      return res.status(403).json({ message: "You are not a member of this team" });
    }

    const usersMap = await findUsersMap([userId]);
    const senderInfo = usersMap.get(userId);
    const created = await TeamMessageModel.create({
      groupId: group._id,
      senderId: userId,
      senderName: senderInfo?.name || "Member",
      senderAvatar: senderInfo?.avatar || "",
      message: text,
      isSystem: false,
    });

    const payload = {
      ...created.toObject(),
      groupId: String(group._id),
      senderId: userId,
    };

    const io = getIo();
    if (io) {
      const targetUserIds = [
        String(group.ownerId),
        ...group.members.map((m) => String(m.userId)),
      ];
      [...new Set(targetUserIds)].forEach((uid) => {
        io.to(uid).emit("team_message", payload);
      });
    }

    res.json({ message: payload });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/users/:id/stats", async (req, res) => {
  const userId = req.params.id;
  if (!isValidObjectId(userId)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  try {
    const [followerCount, followingCount, userIdeas] = await Promise.all([
      FollowModel.countDocuments({ followingId: userId }),
      FollowModel.countDocuments({ followerId: userId }),
      IdeaModel.find({ inovatorId: userId }, { _id: 1 }).lean(),
    ]);
    const ideaIds = userIdeas.map((idea) => idea._id);
    const [likesCount, commentsCount] = ideaIds.length
      ? await Promise.all([
          LikeModel.countDocuments({ ideaId: { $in: ideaIds } }),
          CommentModel.countDocuments({ ideaId: { $in: ideaIds } }),
        ])
      : [0, 0];
    res.json({
      followers: followerCount,
      following: followingCount,
      likes: likesCount,
      comments: commentsCount,
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

module.exports = { socialRouter };
