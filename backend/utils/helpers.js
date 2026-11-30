const mongoose = require("mongoose");
const {
  InovatorModel,
  InvestorModel,
  FreelancerModel,
  CommentModel,
  LikeModel,
  IdeaModel,
  JoinRequestModel,
} = require("../db");
const { getIo } = require("../socket");

function isValidObjectId(value) {
  return Boolean(value) && mongoose.Types.ObjectId.isValid(String(value));
}

function validateAvatar(value) {
  const str = String(value || "").trim();
  if (!str) return "";
  if (str.length > 450000) {
    throw new Error("Profile picture is too large (max ~350KB)");
  }
  const ok =
    str.startsWith("data:image/") ||
    str.startsWith("https://") ||
    str.startsWith("http://");
  if (!ok) {
    throw new Error("Profile picture must be a valid image or URL");
  }
  return str;
}

async function findUsersMap(ids) {
  const validIds = [
    ...new Set(
      (ids || []).filter((id) => isValidObjectId(id)).map((id) => String(id)),
    ),
  ];
  const userMap = new Map();
  if (!validIds.length) return userMap;

  const [inovators, investors, freelancers] = await Promise.all([
    InovatorModel.find({ _id: { $in: validIds } })
      .select("firstname lastname email avatar")
      .lean(),
    InvestorModel.find({ _id: { $in: validIds } })
      .select("firstname lastname email avatar")
      .lean(),
    FreelancerModel.find({ _id: { $in: validIds } })
      .select("firstname lastname email avatar")
      .lean(),
  ]);

  for (const [roleName, list] of [
    ["inovator", inovators],
    ["investor", investors],
    ["freelancer", freelancers],
  ]) {
    for (const u of list) {
      const name = `${u.firstname || ""} ${u.lastname || ""}`.trim() || u.email || "Member";
      userMap.set(String(u._id), { ...u, role: roleName, name });
    }
  }
  return userMap;
}

async function enrichIdeas(ideas) {
  const authorIds = [
    ...new Set(
      ideas
        .map((item) => item.inovatorId)
        .filter((id) => isValidObjectId(id))
        .map((id) => String(id)),
    ),
  ];

  const [authors, commentCounts, likeCounts] = await Promise.all([
    authorIds.length
      ? InovatorModel.find({ _id: { $in: authorIds } })
          .select("firstname lastname avatar")
          .lean()
      : [],
    CommentModel.aggregate([{ $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
    LikeModel.aggregate([{ $group: { _id: "$ideaId", count: { $sum: 1 } } }]),
  ]);

  const authorMap = new Map(
    authors.map((a) => [
      String(a._id),
      {
        name: `${a.firstname || ""} ${a.lastname || ""}`.trim(),
        avatar: a.avatar || "",
      },
    ]),
  );
  const commentMap = new Map(
    commentCounts.map((c) => [String(c._id), c.count]),
  );
  const likeMap = new Map(likeCounts.map((l) => [String(l._id), l.count]));

  return ideas.map((item) => {
    const authorInfo = authorMap.get(String(item.inovatorId));
    const idStr = String(item._id);
    return {
      ...item,
      ...(authorInfo?.name ? { authorName: authorInfo.name } : {}),
      ...(authorInfo?.avatar ? { authorAvatar: authorInfo.avatar } : {}),
      commentCount: commentMap.get(idStr) || 0,
      likeCount: likeMap.get(idStr) || 0,
    };
  });
}

async function handleJoinTeamRequest(req, res, myId, fallbackRole) {
  const {
    name,
    email,
    education,
    role,
    skill_stack,
    experience,
    about_you,
    why_do_want_to_join,
    what_can_you_do,
    anything_to_say,
    idea_id,
    idea_title,
  } = req.body || {};

  if (!String(name || "").trim() || !String(email || "").trim() || (!idea_id && !idea_title)) {
    return res
      .status(400)
      .json({ message: "Name, email, and idea are required" });
  }
  if (idea_id && !isValidObjectId(idea_id)) {
    return res.status(400).json({ message: "Invalid idea_id" });
  }

  try {
    const idea = idea_id
      ? await IdeaModel.findById(idea_id, { _id: true, inovatorId: true, title: true })
      : await IdeaModel.findOne(
          { title: String(idea_title).trim() },
          { _id: true, inovatorId: true, title: true },
        );
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    if (String(idea.inovatorId) === String(myId)) {
      return res.status(400).json({ message: "You own this idea" });
    }

    const existing = await JoinRequestModel.findOne({
      my_id: myId,
      idea_id: idea._id,
      status: { $in: ["pending", "accepted"] },
    });
    if (existing) {
      return res.status(409).json({
        message:
          existing.status === "accepted"
            ? "You are already a member of this idea team"
            : "Join request already sent for this idea",
      });
    }

    const created = await JoinRequestModel.create({
      name: String(name).trim(),
      email: String(email).trim(),
      education: String(education || "").trim(),
      role: String(role || fallbackRole || "member").trim(),
      skill_stack: String(skill_stack || what_can_you_do || "").trim(),
      experience: String(experience || "").trim(),
      about_you: String(about_you || "").trim(),
      why_do_want_to_join: String(why_do_want_to_join || "").trim(),
      what_can_you_do: String(what_can_you_do || skill_stack || "").trim(),
      anything_to_say: String(anything_to_say || "").trim(),
      status: "pending",
      my_id: myId,
      idea_id: idea._id,
      inovator_id: idea.inovatorId,
    });

    const io = getIo();
    if (io && idea.inovatorId) {
      io.to(String(idea.inovatorId)).emit("join_request_received", {
        request: { ...created.toObject(), ideaTitle: idea.title },
      });
    }

    return res.json({ message: "Join request sent!", request: created });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
}

module.exports = {
  isValidObjectId,
  validateAvatar,
  findUsersMap,
  enrichIdeas,
  handleJoinTeamRequest,
};
