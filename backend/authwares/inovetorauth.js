const jwt = require("jsonwebtoken")
const {inovator_secret_token}=require("../config")


function inovatorauth(req, res, next) {
    const authtoken = req.headers.authtoken;
    if (!authtoken) {
        return res.status(401).json({ message: "Token not found" });
    }
    let token = authtoken;
    try {
        const decoded = jwt.verify(token, inovator_secret_token);
        req.inovators_Id = decoded.id;
        next();
    } catch (err) {
        return res.status(403).json({ message: "Invalid token" });
        console.error("Token verification error:", err.message);
    }
}

module.exports = {
    inovatorauth
};