const jwt = require("jsonwebtoken");
const { inovator_secret_token } = require("../config");

function inovatorauth(req, res, next) {
  const authHeader = req.headers.authorization;
  const authtoken =
    req.headers.authtoken ||
    (authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "");
  if (!authtoken) {
    return res.status(401).json({ message: "Token not found" });
  }
  try {
    const decoded = jwt.verify(authtoken, inovator_secret_token);
    req.inovatorId = decoded.id;
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid token" });
  }
}

module.exports = {
  inovatorauth,
};
