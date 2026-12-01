const express = require("express");
const path = require("path");
const app = express();
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Load environment variables
dotenv.config({ path: path.join(__dirname, ".env") });
const { mongodb_url, port, frontend_url, validateConfig } = require("./config.js");
const { initSocket } = require("./socket.js");

const extraOrigins = frontend_url
  ? frontend_url
      .split(",")
      .map((u) => u.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  : [];

const corsOrigins = [
  "http://localhost:5173",
  `http://localhost:${port || 3000}`,
  ...extraOrigins,
];

// Middleware
app.use(express.json({ limit: "2mb" }));
app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  }),
);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

// Routes
const { inovatorRouter } = require("./routes/inovator.js");
const { investorRouter } = require("./routes/investor.js");
const { freelancerRouter } = require("./routes/freelancer.js");
const { socialRouter } = require("./routes/social.js");

app.use("/inovator", inovatorRouter);
app.use("/investor", investorRouter);
app.use("/freelancer", freelancerRouter);
app.use("/social", socialRouter);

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
    validateConfig();
    let connectedUri = mongodb_url;
    console.log("Connecting to MongoDB at:", connectedUri);
    await mongoose
      .connect(connectedUri)
      .then(() => {
        console.log("MongoDB connection established successfully");
      })
      .catch((error) => {
        console.error("MongoDB connection error:", error.message);
        process.exit(1);
      });

    const server = http.createServer(app);
    initSocket(server, corsOrigins);

    server.listen(port || 3000, () => {
      console.log(`Server running on port ${port || 3000}`);
    });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { app, main };
