const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const ObjectId = Schema.ObjectId;

const inovatorSchema = new Schema(
  {
    firstname: { type: String, trim: true, default: "" },
    lastname: { type: String, trim: true, default: "" },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, default: "" },
    googleId: { type: String, default: "" },
    avatar: { type: String, default: "" },
    education: { type: String, trim: true, default: "" },
    skills: { type: String, trim: true, default: "" },
    experience: { type: String, trim: true, default: "" },
    bio: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

const investorSchema = new Schema(
  {
    firstname: { type: String, trim: true, default: "" },
    lastname: { type: String, trim: true, default: "" },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, default: "" },
    googleId: { type: String, default: "" },
    avatar: { type: String, default: "" },
    education: { type: String, trim: true, default: "" },
    skills: { type: String, trim: true, default: "" },
    experience: { type: String, trim: true, default: "" },
    bio: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

const freelancerSchema = new Schema(
  {
    firstname: { type: String, trim: true, default: "" },
    lastname: { type: String, trim: true, default: "" },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, default: "" },
    googleId: { type: String, default: "" },
    avatar: { type: String, default: "" },
    skill_stack: { type: String, trim: true, default: "" },
    education: { type: String, trim: true, default: "" },
    experience: { type: String, trim: true, default: "" },
    bio: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

const applicationSchema = new Schema({
  name: String,
  email: String,
  role: String,
  skill_stack: [String],
  education: String,
  about_you: String,
  idea_id: ObjectId,
  freelancer_id: ObjectId,
  inovator_id: ObjectId,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const ideaSchema = new Schema({
  title: { type: String, unique: true, required: true, trim: true },
  idea: String,
  problem_statment: String,
  description: String,
  vedio: String,
  video: String,
  do_you_have_mvp: Boolean,
  do_you_have_team: Boolean,
  inovatorId: ObjectId,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const joinTeamSchema = new Schema({
  name: String,
  email: String,
  role: String,
  skill_stack: { type: String, default: "" },
  education: String,
  about_you: String,
  experience: String,
  why_do_want_to_join: String,
  what_can_you_do: String,
  anything_to_say: String,
  status: {
    type: String,
    enum: ["pending", "accepted", "declined"],
    default: "pending",
  },
  my_id: ObjectId,
  idea_id: ObjectId,
  inovator_id: ObjectId,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const teamGroupSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    ideaId: { type: ObjectId, required: true, unique: true },
    ownerId: { type: ObjectId, required: true },
    members: [
      {
        userId: { type: ObjectId, required: true },
        role: { type: String, default: "inovator" },
        name: { type: String, default: "" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const teamMessageSchema = new Schema({
  groupId: { type: ObjectId, required: true, index: true },
  senderId: { type: ObjectId, required: true },
  senderName: { type: String, default: "" },
  senderAvatar: { type: String, default: "" },
  message: { type: String, required: true },
  isSystem: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const chatMessageSchema = new Schema({
  from: { type: ObjectId, required: true },
  to: { type: ObjectId, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const followSchema = new Schema({
  followerId: { type: ObjectId, required: true },
  followingId: { type: ObjectId, required: true },
  createdAt: { type: Date, default: Date.now },
});

const likeSchema = new Schema({
  userId: { type: ObjectId, required: true },
  ideaId: { type: ObjectId, required: true },
  createdAt: { type: Date, default: Date.now },
});

const commentSchema = new Schema({
  userId: { type: ObjectId, required: true },
  ideaId: { type: ObjectId, required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const savedSchema = new Schema({
  userId: { type: ObjectId, required: true },
  ideaId: { type: ObjectId, required: true },
  createdAt: { type: Date, default: Date.now },
});

const InovatorModel = mongoose.model("inovators", inovatorSchema);
const InvestorModel = mongoose.model("investors", investorSchema);
const FreelancerModel = mongoose.model("freelancers", freelancerSchema);
const IdeaModel = mongoose.model("ideas", ideaSchema);
const ApplicationModel = mongoose.model("applications", applicationSchema);
const JoinRequestModel = mongoose.model("join_team", joinTeamSchema);
const ChatMessageModel = mongoose.model("chat_messages", chatMessageSchema);
const FollowModel = mongoose.model("follows", followSchema);
const LikeModel = mongoose.model("likes", likeSchema);
const CommentModel = mongoose.model("comments", commentSchema);
const SavedModel = mongoose.model("saves", savedSchema);
const TeamGroupModel = mongoose.model("team_groups", teamGroupSchema);
const TeamMessageModel = mongoose.model("team_messages", teamMessageSchema);

module.exports = {
  InovatorModel,
  InvestorModel,
  FreelancerModel,
  IdeaModel,
  ApplicationModel,
  JoinRequestModel,
  ChatMessageModel,
  FollowModel,
  LikeModel,
  CommentModel,
  SavedModel,
  TeamGroupModel,
  TeamMessageModel,
};
