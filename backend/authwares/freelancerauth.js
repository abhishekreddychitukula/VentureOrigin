const jwt = require("jsonwebtoken");
const { freelancer_secret_token } = require("../config");

function freelancerauth(req, res, next) {
  const authtoken = req.headers.authtoken;
  if (!authtoken) {
    return res.status(401).json({ message: "Token not found" });
  }
  try {
    const decoded = jwt.verify(authtoken, freelancer_secret_token);
    req.freelancerId = decoded.id;
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid token" });
  }
}

module.exports = {
  freelancerauth,
};
