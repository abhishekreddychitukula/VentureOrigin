const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const inovator_secret_token =
  process.env.inovator_secret_token || process.env.inovetor_secret_token;
const investor_secret_token = process.env.investor_secret_token;
const freelancer_secret_token = process.env.freelancer_secret_token;
const mongodb_url = process.env.mongodb_url;
const port = process.env.port;

module.exports = {
  inovator_secret_token,
  investor_secret_token,
  freelancer_secret_token,
  mongodb_url,
  port,
};
