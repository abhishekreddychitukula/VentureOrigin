const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Router } = express;
const dotenv = require("dotenv");
dotenv.config();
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
  const { email, password } = req.body;
  const firstname = req.body.firstname ?? req.body.firstName;
  const lastname = req.body.lastname ?? req.body.lastName;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const existingUser = await InvestorModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 5);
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
  const { email, password } = req.body;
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
      const token = jwt.sign({ id }, investor_secret_token);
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

investorRouter.get("/ideas", investorauth, async (req, res) => {
  try {
    const ideas = await IdeaModel.find();
    res.json({ results: ideas });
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
    idea_title,
  } = req.body;
  const myId = req.investorId;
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

investorRouter.get("/search_user", investorauth, async (req, res) => {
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

module.exports = { investorRouter };
