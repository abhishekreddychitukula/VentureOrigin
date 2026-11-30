const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Router } = express;
const inovatorRouter = Router();
const {
  InvestorModel,
  InovatorModel,
  FreelancerModel,
  IdeaModel,
  ApplicationModel,
  JoinRequestModel,
  LikeModel,
  CommentModel,
  SavedModel,
} = require("../db.js");
const { inovator_secret_token } = require("../config.js");
const { inovatorauth } = require("../authwares/inovatorauth.js");

inovatorRouter.post("/signup", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const firstname = String(
    req.body?.firstname ?? req.body?.firstName ?? "",
  ).trim();
  const lastname = String(
    req.body?.lastname ?? req.body?.lastName ?? "",
  ).trim();
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: "Invalid email address" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await InovatorModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await InovatorModel.create({
      email,
      password: hashedPassword,
      firstname,
      lastname,
    });
    res.json({ message: "You are signed up" });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(400).json({ message: "User already exists" });
    }
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.post("/signin", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const inovator = await InovatorModel.findOne({ email });
    if (!inovator) {
      return res.status(404).json({ message: "No user found, Signup first" });
    }
    const isPasswordValid = await bcrypt.compare(password, inovator.password);
    if (isPasswordValid) {
      const id = inovator._id;
      const token = jwt.sign({ id }, inovator_secret_token, {
        expiresIn: "7d",
      });
      return res.json({ token });
    } else {
      return res.status(401).json({ message: "Incorrect Credentials" });
    }
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/me", inovatorauth, async (req, res) => {
  try {
    const user = await InovatorModel.findById(req.inovatorId)
      .select("-password")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ user: { ...user, role: "inovator" } });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.put("/me", inovatorauth, async (req, res) => {
  const updates = {};
  ["firstname", "lastname", "education", "skills", "experience", "bio"].forEach(
    (field) => {
      if (req.body?.[field] !== undefined) {
        updates[field] = String(req.body[field]).trim();
      }
    },
  );
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "No profile fields to update" });
  }
  try {
    const user = await InovatorModel.findByIdAndUpdate(
      req.inovatorId,
      { $set: updates },
      { new: true },
    )
      .select("-password")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "Profile updated", user: { ...user, role: "inovator" } });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.post("/add_idea", inovatorauth, async (req, res) => {
  const inovatorId = req.inovatorId;
  const title = String(req.body?.title || "").trim();
  const idea = String(req.body?.idea || "").trim();
  const problem_statment = String(
    req.body?.problem_statment ?? req.body?.problem_statement ?? "",
  ).trim();
  const description = String(req.body?.description || "").trim();
  const videoUrl = String(req.body?.vedio ?? req.body?.video ?? "").trim();

  if (!title || (!idea && !problem_statment && !description)) {
    return res
      .status(400)
      .json({ message: "Title and idea details are required" });
  }

  try {
    const created = await IdeaModel.create({
      title,
      idea,
      problem_statment,
      description,
      vedio: videoUrl,
      video: videoUrl,
      do_you_have_mvp: Boolean(req.body?.do_you_have_mvp),
      do_you_have_team: Boolean(req.body?.do_you_have_team),
      inovatorId,
    });
    res.json({ message: "Idea added successfully", idea: created });
  } catch (err) {
    if (err && err.code === 11000) {
      return res
        .status(409)
        .json({ message: "An idea with this title already exists" });
    }
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.put("/add_update", inovatorauth, async (req, res) => {
  const selectedPostId = req.body?.id;
  if (!selectedPostId || !mongoose.Types.ObjectId.isValid(String(selectedPostId))) {
    return res.status(400).json({ message: "Valid idea id is required" });
  }

  const updateFields = {};
  ["title", "idea", "description"].forEach((field) => {
    if (req.body?.[field] !== undefined) {
      updateFields[field] = String(req.body[field]).trim();
    }
  });
  const problemVal = req.body?.problem_statment ?? req.body?.problem_statement;
  if (problemVal !== undefined) {
    updateFields.problem_statment = String(problemVal).trim();
  }
  const videoVal = req.body?.vedio ?? req.body?.video;
  if (videoVal !== undefined) {
    const trimmedVideo = String(videoVal).trim();
    updateFields.vedio = trimmedVideo;
    updateFields.video = trimmedVideo;
  }
  ["do_you_have_mvp", "do_you_have_team"].forEach((field) => {
    if (req.body?.[field] !== undefined) {
      updateFields[field] = Boolean(req.body[field]);
    }
  });

  if (Object.keys(updateFields).length === 0) {
    return res.status(400).json({ message: "No update fields provided" });
  }
  if (updateFields.title !== undefined && !updateFields.title) {
    return res.status(400).json({ message: "Title cannot be empty" });
  }

  try {
    const existing = await IdeaModel.findById(selectedPostId);
    if (!existing) {
      return res.status(404).json({ message: "Idea not found" });
    }
    if (String(existing.inovatorId) !== String(req.inovatorId)) {
      return res
        .status(403)
        .json({ message: "You can only update your own ideas" });
    }

    const updated = await IdeaModel.findByIdAndUpdate(
      selectedPostId,
      { $set: updateFields },
      { new: true },
    );
    res.json({ message: "Updated successfully!", idea: updated });
  } catch (err) {
    if (err && err.code === 11000) {
      return res
        .status(409)
        .json({ message: "An idea with this title already exists" });
    }
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.delete("/delete-idea", inovatorauth, async (req, res) => {
  const ideaId = req.body?.id || req.query?.id;
  const ideaTitle = req.body?.title || req.query?.title;

  if (!ideaId && !ideaTitle) {
    return res.status(400).json({ message: "Idea id or title is required" });
  }
  if (ideaId && !mongoose.Types.ObjectId.isValid(String(ideaId))) {
    return res.status(400).json({ message: "Invalid idea id" });
  }

  try {
    const existing = ideaId
      ? await IdeaModel.findById(ideaId)
      : await IdeaModel.findOne({ title: String(ideaTitle).trim() });

    if (!existing) {
      return res.status(404).json({ message: "Idea not found" });
    }
    if (String(existing.inovatorId) !== String(req.inovatorId)) {
      return res
        .status(403)
        .json({ message: "You can only delete your own ideas" });
    }

    await Promise.all([
      IdeaModel.deleteOne({ _id: existing._id }),
      LikeModel.deleteMany({ ideaId: existing._id }),
      CommentModel.deleteMany({ ideaId: existing._id }),
      SavedModel.deleteMany({ ideaId: existing._id }),
    ]);

    res.json({ message: "Idea deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/mvp_applications", inovatorauth, async (req, res) => {
  try {
    const applications = await ApplicationModel.find({
      inovator_id: req.inovatorId,
    }).sort({ createdAt: -1 });
    res.json({ result: applications });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/ideas", inovatorauth, async (req, res) => {
  try {
    const ideas = await IdeaModel.find().sort({ createdAt: -1 }).lean();
    const authorIds = [
      ...new Set(
        ideas
          .map((item) => item.inovatorId)
          .filter((id) => id && mongoose.Types.ObjectId.isValid(String(id)))
          .map((id) => String(id)),
      ),
    ];
    const authors = authorIds.length
      ? await InovatorModel.find({ _id: { $in: authorIds } })
          .select("firstname lastname")
          .lean()
      : [];
    const authorMap = new Map(
      authors.map((a) => [
        String(a._id),
        `${a.firstname || ""} ${a.lastname || ""}`.trim(),
      ]),
    );
    const results = ideas.map((item) => {
      const authorName = authorMap.get(String(item.inovatorId)) || "";
      return {
        ...item,
        ...(authorName ? { authorName } : {}),
      };
    });
    res.json({ results });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.post("/join_team", inovatorauth, async (req, res) => {
  const {
    name,
    email,
    education,
    role,
    experience,
    about_you,
    why_do_want_to_join,
    what_can_you_do,
    anything_to_say,
    idea_id,
    idea_title,
  } = req.body || {};
  const myId = req.inovatorId;

  if (!name || !email || (!idea_id && !idea_title)) {
    return res
      .status(400)
      .json({ message: "Name, email, and idea are required" });
  }
  if (idea_id && !mongoose.Types.ObjectId.isValid(String(idea_id))) {
    return res.status(400).json({ message: "Invalid idea_id" });
  }

  try {
    const idea = idea_id
      ? await IdeaModel.findById(idea_id, { _id: true, inovatorId: true })
      : await IdeaModel.findOne(
          { title: String(idea_title).trim() },
          { _id: true, inovatorId: true },
        );
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    await JoinRequestModel.create({
      name,
      email,
      education,
      role,
      experience,
      about_you,
      why_do_want_to_join,
      what_can_you_do,
      anything_to_say,
      my_id: myId,
      idea_id: idea._id,
      inovator_id: idea.inovatorId,
    });
    res.json({ message: "Request sent!!" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/join_requests", inovatorauth, async (req, res) => {
  const inovatorId = req.inovatorId;
  try {
    const requests = await JoinRequestModel.find({
      inovator_id: inovatorId,
    }).sort({ createdAt: -1 });
    res.json({ requests });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/search_user", inovatorauth, async (req, res) => {
  const searchTerm = String(req.query?.name ?? req.body?.name ?? "").trim();
  if (!searchTerm) {
    return res.json({ search_results: [] });
  }
  const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = {
    $or: [
      { firstname: { $regex: escaped, $options: "i" } },
      { lastname: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
    ],
  };

  try {
    const [inovatorResults, investorResults, freelancerResults] =
      await Promise.all([
        InovatorModel.find(filter).select("-password").lean(),
        InvestorModel.find(filter).select("-password").lean(),
        FreelancerModel.find(filter).select("-password").lean(),
      ]);
    res.json({
      search_results: [
        ...inovatorResults.map((u) => ({ ...u, role: "inovator" })),
        ...investorResults.map((u) => ({ ...u, role: "investor" })),
        ...freelancerResults.map((u) => ({ ...u, role: "freelancer" })),
      ],
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

module.exports = { inovatorRouter };
