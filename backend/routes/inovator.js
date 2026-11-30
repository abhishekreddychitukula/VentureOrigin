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
const { getIo } = require("../socket.js");
const {
  TeamGroupModel,
  TeamMessageModel,
} = require("../db.js");
const {
  isValidObjectId,
  validateAvatar,
  findUsersMap,
  enrichIdeas,
  handleJoinTeamRequest,
} = require("../utils/helpers.js");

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
    if (!inovator.password) {
      return res
        .status(401)
        .json({ message: "This account uses Google Sign-In. Please continue with Google." });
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
  if (req.body?.avatar !== undefined) {
    try {
      updates.avatar = validateAvatar(req.body.avatar);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }
  }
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
    const results = await enrichIdeas(ideas);
    res.json({ results });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.post("/join_team", inovatorauth, (req, res) =>
  handleJoinTeamRequest(req, res, req.inovatorId, "inovator"),
);

inovatorRouter.get("/join_requests", inovatorauth, async (req, res) => {
  const inovatorId = req.inovatorId;
  try {
    const requests = await JoinRequestModel.find({
      inovator_id: inovatorId,
    })
      .sort({ createdAt: -1 })
      .lean();

    const ideaIds = [
      ...new Set(
        requests
          .map((r) => r.idea_id)
          .filter((id) => isValidObjectId(id))
          .map((id) => String(id)),
      ),
    ];
    const [ideasList, groupsList, usersMap] = await Promise.all([
      ideaIds.length
        ? IdeaModel.find({ _id: { $in: ideaIds } }).select("title").lean()
        : [],
      ideaIds.length
        ? TeamGroupModel.find({ ideaId: { $in: ideaIds } })
            .select("_id ideaId name")
            .lean()
        : [],
      findUsersMap(requests.map((r) => r.my_id)),
    ]);

    const ideaMap = new Map(ideasList.map((i) => [String(i._id), i.title]));
    const groupMap = new Map(groupsList.map((g) => [String(g.ideaId), g]));

    const enriched = requests.map((r) => {
      const group = groupMap.get(String(r.idea_id));
      const sender = usersMap.get(String(r.my_id));
      return {
        ...r,
        status: r.status || "pending",
        ideaTitle: ideaMap.get(String(r.idea_id)) || "Project Idea",
        hasGroup: Boolean(group),
        groupId: group ? String(group._id) : null,
        groupName: group?.name || null,
        applicantAvatar: sender?.avatar || "",
      };
    });
    res.json({ requests: enriched });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: err.message });
  }
});

inovatorRouter.post(
  "/join_requests/:requestId/accept",
  inovatorauth,
  async (req, res) => {
    const { requestId } = req.params;
    const ownerId = req.inovatorId;
    const createGroup = Boolean(req.body?.createGroup);
    const customGroupName = String(req.body?.groupName || "").trim();

    if (!isValidObjectId(requestId)) {
      return res.status(400).json({ message: "Invalid request id" });
    }

    try {
      const request = await JoinRequestModel.findById(requestId);
      if (!request) {
        return res.status(404).json({ message: "Join request not found" });
      }
      if (String(request.inovator_id) !== String(ownerId)) {
        return res
          .status(403)
          .json({ message: "Only the idea owner can accept join requests" });
      }

      const [idea, ownerDoc] = await Promise.all([
        IdeaModel.findById(request.idea_id).select("title").lean(),
        InovatorModel.findById(ownerId).select("firstname lastname email").lean(),
      ]);
      const ideaTitle = idea?.title || "Startup Team";
      const ownerName =
        `${ownerDoc?.firstname || ""} ${ownerDoc?.lastname || ""}`.trim() ||
        ownerDoc?.email ||
        "Founder";

      let group = await TeamGroupModel.findOne({ ideaId: request.idea_id });

      if (!group && !createGroup) {
        return res.json({
          needsGroupCreation: true,
          requestId: String(request._id),
          ideaId: String(request.idea_id),
          ideaTitle,
          suggestedGroupName: ideaTitle,
          applicantName: request.name || "Member",
        });
      }

      let groupCreated = false;
      const applicantId = request.my_id;
      const applicantRole = request.role || "member";
      const applicantName = request.name || "Member";

      if (!group) {
        const groupName = customGroupName || ideaTitle;
        const initialMembers = [
          { userId: ownerId, role: "inovator", name: ownerName },
        ];
        if (applicantId && String(applicantId) !== String(ownerId)) {
          initialMembers.push({
            userId: applicantId,
            role: applicantRole,
            name: applicantName,
          });
        }
        group = await TeamGroupModel.create({
          name: groupName,
          ideaId: request.idea_id,
          ownerId,
          members: initialMembers,
        });
        groupCreated = true;

        await TeamMessageModel.create({
          groupId: group._id,
          senderId: ownerId,
          senderName: ownerName,
          message: `${ownerName} created team group "${group.name}". ${applicantName} joined the team.`,
          isSystem: true,
        });
      } else {
        const alreadyMember = group.members.some(
          (m) => String(m.userId) === String(applicantId),
        );
        if (applicantId && !alreadyMember) {
          group.members.push({
            userId: applicantId,
            role: applicantRole,
            name: applicantName,
          });
          await group.save();

          await TeamMessageModel.create({
            groupId: group._id,
            senderId: applicantId,
            senderName: applicantName,
            message: `${applicantName} joined the team.`,
            isSystem: true,
          });
        }
      }

      request.status = "accepted";
      await request.save();

      const io = getIo();
      if (io) {
        const memberIds = [
          String(ownerId),
          ...group.members.map((m) => String(m.userId)),
        ];
        [...new Set(memberIds)].forEach((uid) => {
          io.to(uid).emit("team_updated", {
            groupId: String(group._id),
            ideaId: String(group.ideaId),
            requestId: String(request._id),
          });
        });
      }

      return res.json({
        accepted: true,
        groupCreated,
        group,
        message: groupCreated
          ? `Created "${group.name}" and added ${applicantName}`
          : `Added ${applicantName} to "${group.name}"`,
      });
    } catch (err) {
      return res
        .status(500)
        .json({ message: "Internal Server Error", error: err.message });
    }
  },
);

inovatorRouter.post(
  "/join_requests/:requestId/decline",
  inovatorauth,
  async (req, res) => {
    const { requestId } = req.params;
    if (!isValidObjectId(requestId)) {
      return res.status(400).json({ message: "Invalid request id" });
    }
    try {
      const request = await JoinRequestModel.findById(requestId);
      if (!request) {
        return res.status(404).json({ message: "Join request not found" });
      }
      if (String(request.inovator_id) !== String(req.inovatorId)) {
        return res
          .status(403)
          .json({ message: "Only the idea owner can decline join requests" });
      }
      request.status = "declined";
      await request.save();
      res.json({ declined: true, message: "Request declined" });
    } catch (err) {
      res
        .status(500)
        .json({ message: "Internal Server Error", error: err.message });
    }
  },
);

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
