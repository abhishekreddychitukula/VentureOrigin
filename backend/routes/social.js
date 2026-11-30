const express = require("express");
const { Router } = express;
const jwt = require("jsonwebtoken");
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
} = require("../db");

const socialRouter = Router();
socialRouter.use(express.json());

// Generic auth: try the three role tokens and set req.user = { id, role }
function genericAuth(req, res, next) {
  const token = req.headers.authtoken;
  if (!token) return res.status(401).json({ message: "Token not found" });
  const tries = [
    { secret: inovator_secret_token, role: "inovator" },
    { secret: investor_secret_token, role: "investor" },
    { secret: freelancer_secret_token, role: "freelancer" },
  ];
  for (const t of tries) {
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

socialRouter.post("/follow", genericAuth, async (req, res) => {
  const followerId = req.user.id;
  const { targetId } = req.body;
  if (!targetId) return res.status(400).json({ message: "targetId required" });
  try {
    const exists = await FollowModel.findOne({
      followerId,
      followingId: targetId,
    });
    if (!exists)
      await FollowModel.create({ followerId, followingId: targetId });
    const io = getIo();
    if (io)
      io.to(String(targetId)).emit("follow_update", {
        followerId,
        action: "follow",
      });
    res.json({ message: "Followed" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.delete("/follow", genericAuth, async (req, res) => {
  const followerId = req.user.id;
  const targetId = req.body.targetId || req.query.targetId;
  if (!targetId) return res.status(400).json({ message: "targetId required" });
  try {
    await FollowModel.deleteOne({ followerId, followingId: targetId });
    const io = getIo();
    if (io)
      io.to(String(targetId)).emit("follow_update", {
        followerId,
        action: "unfollow",
      });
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
  try {
    const exists = await LikeModel.findOne({ userId, ideaId });
    if (!exists) await LikeModel.create({ userId, ideaId });
    const idea = await IdeaModel.findById(ideaId);
    const ownerId = idea?.inovatorId;
    const io = getIo();
    if (io && ownerId)
      io.to(String(ownerId)).emit("like_update", { ideaId, userId });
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
  try {
    await LikeModel.deleteOne({ userId, ideaId });
    const idea = await IdeaModel.findById(ideaId);
    const ownerId = idea?.inovatorId;
    const io = getIo();
    if (io && ownerId)
      io.to(String(ownerId)).emit("like_update", {
        ideaId,
        userId,
        removed: true,
      });
    res.json({ message: "Unliked" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.post("/ideas/:id/comment", genericAuth, async (req, res) => {
  const userId = req.user.id;
  const ideaId = req.params.id;
  const { text } = req.body;
  if (!text) return res.status(400).json({ message: "text required" });
  try {
    const created = await CommentModel.create({ userId, ideaId, text });
    const idea = await IdeaModel.findById(ideaId);
    const ownerId = idea?.inovatorId;
    const io = getIo();
    if (io && ownerId)
      io.to(String(ownerId)).emit("comment_added", {
        ideaId,
        comment: created,
      });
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
  try {
    const exists = await SavedModel.findOne({ userId, ideaId });
    if (!exists) await SavedModel.create({ userId, ideaId });
    const idea = await IdeaModel.findById(ideaId);
    const ownerId = idea?.inovatorId;
    const io = getIo();
    if (io && ownerId)
      io.to(String(ownerId)).emit("save_update", { ideaId, userId });
    res.json({ message: "Saved" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

socialRouter.get("/users/:id/stats", async (req, res) => {
  const userId = req.params.id;
  try {
    const followerCount = await FollowModel.countDocuments({
      followingId: userId,
    });
    const followingCount = await FollowModel.countDocuments({
      followerId: userId,
    });
    const userIdeas = await IdeaModel.find({ inovatorId: userId }, { _id: 1 });
    const ideaIds = userIdeas.map((idea) => idea._id);
    const likesCount = await LikeModel.countDocuments({
      ideaId: { $in: ideaIds },
    });
    const commentsCount = await CommentModel.countDocuments({
      ideaId: { $in: ideaIds },
    });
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