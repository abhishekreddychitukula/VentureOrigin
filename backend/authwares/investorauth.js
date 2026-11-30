const jwt = require("jsonwebtoken");
const { investor_secret_token } = require("../config");

function investorauth(req, res, next) {
  const authtoken = req.headers.authtoken;
  if (!authtoken) {
    return res.status(401).json({ message: "Token not found" });
  }
  try {
    const decoded = jwt.verify(authtoken, investor_secret_token);
    req.investorId = decoded.id;
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid token" });
  }
}

module.exports = {
  investorauth,
};
