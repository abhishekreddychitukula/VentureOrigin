const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Router } = express;
const dotenv = require("dotenv");
dotenv.config();
const inovatorRouter = Router();
const {
  InvestorModel,
  InovatorModel,
  FreelancerModel,
  IdeaModel,
  ApplicationModel,
  JoinRequestModel,
} = require("../db.js");
const { inovator_secret_token } = require("../config.js");
const { inovatorauth } = require("../authwares/inovatorauth.js");
inovatorRouter.use(express.json());

inovatorRouter.post("/signup", async (req, res) => {
  const { email, password } = req.body;
  const firstname = req.body.firstname ?? req.body.firstName;
  const lastname = req.body.lastname ?? req.body.lastName;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const existingUser = await InovatorModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 5);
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
  const { email, password } = req.body;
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
      const token = jwt.sign({ id }, inovator_secret_token);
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

inovatorRouter.post("/add_idea", inovatorauth, async (req, res) => {
  const inovatorId = req.inovatorId;
  const {
    title,
    idea,
    problem_statment,
    description,
    do_you_have_mvp,
    do_you_have_team,
  } = req.body;
  try {
    await IdeaModel.create({
      title,
      idea,
      problem_statment,
      description,
      do_you_have_mvp,
      do_you_have_team,
      inovatorId,
    });
    res.json({ message: "Idea added successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.put("/add_update", inovatorauth, async (req, res) => {
  const selectedPostId = req.body.id;
  const updateFields = {};
  [
    "title",
    "problem_statment",
    "idea",
    "description",
    "do_you_have_mvp",
    "do_you_have_team",
  ].forEach((field) => {
    if (req.body[field] !== undefined) {
      updateFields[field] = req.body[field];
    }
  });
  try {
    await IdeaModel.updateOne(
      { _id: selectedPostId },
      { $set: updateFields },
    );
    res.json({ message: "Updated successfully!" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.delete("/delete-idea", inovatorauth, async (req, res) => {
  const ideaTitle = req.body.title;
  try {
    await IdeaModel.deleteOne({ title: ideaTitle });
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
    });
    res.json({ result: applications });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/ideas", inovatorauth, async (req, res) => {
  try {
    const ideas = await IdeaModel.find().sort({ createdAt: -1 });
    res.json({ results: ideas });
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
    idea_title,
  } = req.body;
  const myId = req.inovatorId;
  try {
    const idea = await IdeaModel.findOne(
      { title: idea_title },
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
    const requests = await JoinRequestModel.find({ inovator_id: inovatorId });
    res.json({ requests });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.get("/search_user", inovatorauth, async (req, res) => {
  const searchTerm = req.query.name ?? req.body.name;
  try {
    const inovatorResults = await InovatorModel.find({
      $or: [
        { firstname: { $regex: searchTerm, $options: "i" } },
        { lastname: { $regex: searchTerm, $options: "i" } },
      ],
    });
    const investorResults = await InvestorModel.find({
      $or: [
        { firstname: { $regex: searchTerm, $options: "i" } },
        { lastname: { $regex: searchTerm, $options: "i" } },
      ],
    });
    const freelancerResults = await FreelancerModel.find({
      $or: [
        { firstname: { $regex: searchTerm, $options: "i" } },
        { lastname: { $regex: searchTerm, $options: "i" } },
      ],
    });
    res.json({
      search_results: [
        ...inovatorResults,
        ...investorResults,
        ...freelancerResults,
      ],
    });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

module.exports = { inovatorRouter };
