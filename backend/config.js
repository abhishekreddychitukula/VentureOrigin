const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const inovator_secret_token =
  process.env.inovator_secret_token || process.env.inovetor_secret_token;
const investor_secret_token = process.env.investor_secret_token;
const freelancer_secret_token = process.env.freelancer_secret_token;
const mongodb_url = process.env.mongodb_url;
const port = process.env.PORT || process.env.port;
const frontend_url = String(process.env.FRONTEND_URL || "")
  .trim()
  .replace(/\/+$/, "");
const google_client_id =
  process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || "";

function validateConfig() {
  const missing = [];
  if (!mongodb_url) missing.push("mongodb_url");
  if (!inovator_secret_token) missing.push("inovator_secret_token");
  if (!investor_secret_token) missing.push("investor_secret_token");
  if (!freelancer_secret_token) missing.push("freelancer_secret_token");

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables in backend/.env: ${missing.join(", ")}`,
    );
  }
}

module.exports = {
  inovator_secret_token,
  investor_secret_token,
  freelancer_secret_token,
  mongodb_url,
  port,
  frontend_url,
  google_client_id,
  validateConfig,
};
