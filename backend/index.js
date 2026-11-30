const express = require("express");
const app = express();
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4","0.0.0.0"]);

// Load environment variables
dotenv.config();
const { mongodb_url, port } = require("./config.js");
const {
  InovatorModel,
  InvestorModel,
  FreelancerModel,
  IdeaModel,
  ApplicationModel,
  JOIN_REQMODEL,
  ChatMessageModel,
} = require("./db.js");

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:5173", `http://localhost:${port}`],
    credentials: true,
  }),
);

// Routes
const { inovatorRouter } = require("./routes/inovator.js");
const { investorRouter } = require("./routes/investor.js");
const { freelancerRouter } = require("./routes/freelancer.js");

app.use("/inovator", inovatorRouter);
app.use("/investor", investorRouter);
app.use("/freelancer", freelancerRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Something went wrong!",
    error: err.message,
  });
});


// MongoDB connection and server start
async function main() {
  try {
    let connectedUri = mongodb_url;
    console.log("Connecting to MongoDB at:", connectedUri);
    await mongoose.connect(connectedUri)
    .then(() => {
      console.log("MongoDB connection established successfully");
    })
    .catch((error) => {
      console.error("MongoDB connection error:", error.message);
      process.exit(1);
    });
    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: ["http://localhost:5173", `http://localhost:${port}`],
        credentials: true,
      },
    });

    const { setIo } = require("./socket");
    setIo(io);

    io.on("connection", (socket) => {
      console.log("Socket connected:", socket.id);

      socket.on("join", (userId) => {
        if (userId) {
          socket.join(userId.toString());
          console.log(`Socket ${socket.id} joined room ${userId}`);
        }
      });

      socket.on("private_message", async (payload) => {
        // payload: { from, to, message }
        try {
          const { from, to, message } = payload || {};
          if (!from || !to || !message) return;

          // persist message
          await ChatMessageModel.create({ from, to, message });

          // emit to recipient room and sender
          io.to(to.toString()).emit("private_message", {
            from,
            to,
            message,
            createdAt: new Date(),
          });
        } catch (err) {
          console.error("Error handling private_message:", err.message);
        }
      });

      socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
      });
    });

    // attach social routes (requires io to be set in socket.js)
    const { socialRouter } = require("./routes/social");
    app.use("/social", socialRouter);

    server.listen(port || 3000, () => {
      console.log(`Server running on port ${port || 3000}`);
    });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
}

main();