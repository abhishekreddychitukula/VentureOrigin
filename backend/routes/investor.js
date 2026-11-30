const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Router } = express;
const investorRouter = Router();
const {
  InovatorModel,
  InvestorModel,
  FreelancerModel,
  IdeaModel,
  JoinRequestModel,
} = require("../db.js");
const { investor_secret_token } = require("../config.js");
const { investorauth } = require("../authwares/investorauth.js");

investorRouter.post("/signup", async (req, res) => {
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

    const existingUser = await InvestorModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await InvestorModel.create({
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

investorRouter.post("/signin", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const investor = await InvestorModel.findOne({ email });
    if (!investor) {
      return res.status(404).json({ message: "No user found, Signup first" });
    }
    const isPasswordValid = await bcrypt.compare(password, investor.password);
    if (isPasswordValid) {
      const id = investor._id;
      const token = jwt.sign({ id }, investor_secret_token, {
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

investorRouter.get("/me", investorauth, async (req, res) => {
  try {
    const user = await InvestorModel.findById(req.investorId)
      .select("-password")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ user: { ...user, role: "investor" } });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

investorRouter.put("/me", investorauth, async (req, res) => {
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
    const user = await InvestorModel.findByIdAndUpdate(
      req.investorId,
      { $set: updates },
      { new: true },
    )
      .select("-password")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "Profile updated", user: { ...user, role: "investor" } });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

investorRouter.get("/ideas", investorauth, async (req, res) => {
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

investorRouter.post("/join_team", investorauth, async (req, res) => {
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
  const myId = req.investorId;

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

investorRouter.get("/search_user", investorauth, async (req, res) => {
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

module.exports = { investorRouter };
