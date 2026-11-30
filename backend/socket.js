const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const {
  inovator_secret_token,
  investor_secret_token,
  freelancer_secret_token,
} = require("./config");
const { ChatMessageModel } = require("./db");

let _io = null;

function setIo(io) {
  _io = io;
}

function getIo() {
  return _io;
}

function isValidObjectId(value) {
  return Boolean(value) && mongoose.Types.ObjectId.isValid(String(value));
}

function verifySocketToken(token) {
  if (!token || typeof token !== "string") return null;
  const tries = [
    { secret: inovator_secret_token, role: "inovator" },
    { secret: investor_secret_token, role: "investor" },
    { secret: freelancer_secret_token, role: "freelancer" },
  ];
  for (const t of tries) {
    if (!t.secret) continue;
    try {
      const decoded = jwt.verify(token, t.secret);
      return { id: decoded.id, role: t.role };
    } catch {
      // try next role secret
    }
  }
  return null;
}

function initSocket(server, corsOrigins) {
  const io = new Server(server, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
  });

  setIo(io);

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token || socket.handshake.headers?.authtoken;
    if (!token) return next();

    const user = verifySocketToken(token);
    if (!user) {
      return next(new Error("Invalid token"));
    }
    socket.user = user;
    return next();
  });

  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    if (socket.user?.id && isValidObjectId(socket.user.id)) {
      socket.join(String(socket.user.id));
    }

    socket.on("join", (userId) => {
      const roomId = socket.user?.id || userId;
      if (!isValidObjectId(roomId)) return;
      socket.join(String(roomId));
      console.log(`Socket ${socket.id} joined room ${roomId}`);
    });

    socket.on("private_message", async (payload) => {
      // payload: { from, to, message }
      try {
        const from = socket.user?.id || payload?.from;
        const to = payload?.to;
        const message = String(payload?.message || "").trim();

        if (!isValidObjectId(from) || !isValidObjectId(to) || !message) {
          socket.emit("private_message_error", {
            message: "Valid sender, recipient, and non-empty message are required",
          });
          return;
        }

        const saved = await ChatMessageModel.create({ from, to, message });

        if (String(to) !== String(from)) {
          io.to(String(to)).emit("private_message", {
            _id: saved._id,
            from: String(from),
            to: String(to),
            message: saved.message,
            createdAt: saved.createdAt,
          });
        }
      } catch (err) {
        console.error("Error handling private_message:", err.message);
        socket.emit("private_message_error", {
          message: "Failed to send message",
        });
      }
    });

    socket.on("error", (err) => {
      console.error("Socket error:", err.message);
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });

  return io;
}

module.exports = { setIo, getIo, initSocket };
