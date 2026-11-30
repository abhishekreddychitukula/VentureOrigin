const express = require("express");
const { Router } = express;
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const {
  inovator_secret_token,
  investor_secret_token,
  freelancer_secret_token,
} = require("../config");
const { getIo } = require("../socket");
const {
  FollowModel,
  LikeModel,
  CommentModel,
  SavedModel,
  IdeaModel,
  ChatMessageModel,
  InovatorModel,
  InvestorModel,
  FreelancerModel,
} = require("../db");

const socialRouter = Router();

function isValidObjectId(value) {
  return Boolean(value) && mongoose.Types.ObjectId.isValid(String(value));
}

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
    const [follows, likes, saves] = await Promise.all([
      FollowModel.find({ followerId: userId }).select("followingId").lean(),
      LikeModel.find({ userId }).select("ideaId").lean(),
      SavedModel.find({ userId }).select("ideaId").lean(),
    ]);
    res.json({
      userId,
      role: req.user.role,
      followingIds: [...new Set(follows.map((f) => String(f.followingId)))],
      likedIds: [...new Set(likes.map((l) => String(l.ideaId)))],
      savedIds: [...new Set(saves.map((s) => String(s.ideaId)))],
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
    const userIds = [
      ...new Set(
        comments
          .map((c) => c.userId)
          .filter((id) => isValidObjectId(id))
          .map((id) => String(id)),
      ),
    ];
    const [inovators, investors, freelancers] = userIds.length
      ? await Promise.all([
          InovatorModel.find({ _id: { $in: userIds } })
            .select("firstname lastname email")
            .lean(),
          InvestorModel.find({ _id: { $in: userIds } })
            .select("firstname lastname email")
            .lean(),
          FreelancerModel.find({ _id: { $in: userIds } })
            .select("firstname lastname email")
            .lean(),
        ])
      : [[], [], []];
    const userMap = new Map();
    [...inovators, ...investors, ...freelancers].forEach((u) => {
      const name = `${u.firstname || ""} ${u.lastname || ""}`.trim() || u.email;
      userMap.set(String(u._id), name);
    });
    const enriched = comments.map((c) => ({
      ...c,
      author: userMap.get(String(c.userId)) || "User",
    }));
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

socialRouter.get("/messages/:peerId", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const peerId = req.params.peerId;
  if (!isValidObjectId(peerId)) {
    return res.status(400).json({ message: "Invalid peerId" });
  }
  try {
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
