const jwt = require("jsonwebtoken");
const config = require("../config/config");
const adminModel = require("../models/admin.model");

const denyAdmin = (req, res, status, message) => {
  if (req.accepts("html")) return res.redirect("/");
  return res.status(status).json({ success: false, message });
};

// ---------- Auth middleware ----------
const requireAdmin = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) return denyAdmin(req, res, 401, "Admin authentication required");

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET_KEY);
    if (decoded.role !== "admin") return denyAdmin(req, res, 403, "Admin access required");

    const admin = await adminModel.findById(decoded.id);
    if (!admin) return denyAdmin(req, res, 401, "Admin account not found");

    req.admin = admin;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return denyAdmin(req, res, 401, "Admin session is invalid or expired");
    }

    console.error("Admin authentication failed:", error);
    if (req.accepts("html")) return res.redirect("/");
    return res.status(500).json({ success: false, message: "Could not verify admin session" });
  }
};

module.exports = requireAdmin;
