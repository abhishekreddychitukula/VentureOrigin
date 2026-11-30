const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Router } = express;
const dotenv = require("dotenv");
dotenv.config();
const freelancerRouter = Router();
const {
  FreelancerModel,
  InvestorModel,
  InovatorModel,
  IdeaModel,
  ApplicationModel,
  JoinRequestModel,
} = require("../db.js");
const { freelancer_secret_token } = require("../config.js");
const { freelancerauth } = require("../authwares/freelancerauth.js");

freelancerRouter.post("/signup", async (req, res) => {
  const { email, password, skill_stack, education } = req.body;
  const firstname = req.body.firstname ?? req.body.firstName;
  const lastname = req.body.lastname ?? req.body.lastName;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const existingUser = await FreelancerModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 5);
    await FreelancerModel.create({
      email,
      password: hashedPassword,
      firstname,
      lastname,
      skill_stack,
      education,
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

freelancerRouter.post("/signin", async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const freelancer = await FreelancerModel.findOne({ email });
    if (!freelancer) {
      return res.status(404).json({ message: "No user found, Signup first" });
    }
    const isPasswordValid = await bcrypt.compare(
      password,
      freelancer.password,
    );
    if (isPasswordValid) {
      const token = jwt.sign({ id: freelancer._id }, freelancer_secret_token);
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

freelancerRouter.get("/ideas", freelancerauth, async (req, res) => {
  try {
    const ideas = await IdeaModel.find();
    res.json({ results: ideas });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

freelancerRouter.get("/search_user", freelancerauth, async (req, res) => {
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

freelancerRouter.post("/mvp_application", freelancerauth, async (req, res) => {
  const { name, email, education, role, skill_stack, about_you, idea_title } =
    req.body;
  const freelancerId = req.freelancerId;
  try {
    const idea = await IdeaModel.findOne(
      { title: idea_title },
      { _id: true, inovatorId: true },
    );
    if (!idea) {
      return res.status(404).json({ message: "Idea not found" });
    }
    await ApplicationModel.create({
      name,
      email,
      education,
      role,
      skill_stack,
      about_you,
      freelancer_id: freelancerId,
      idea_id: idea._id,
      inovator_id: idea.inovatorId,
    });
    res.json({ message: "Application sent!!" });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

freelancerRouter.post("/join_team", freelancerauth, async (req, res) => {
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
  const myId = req.freelancerId;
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

module.exports = { freelancerRouter };
