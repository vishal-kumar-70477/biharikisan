const jwt = require("jsonwebtoken");
const config = require("../config/config");

function requireSocketRole(role, accountModel) {
  return async (socket, next) => {
    const token = socket.request.cookies.refreshToken;
    if (!token) return next(new Error("Login required"));

    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET_KEY);
    } catch {
      return next(new Error("Invalid or expired login"));
    }
    if (!decoded.id || decoded.role !== role) {
      return next(new Error("Access denied"));
    }

    try {
      socket.user = await accountModel.findOne({ _id: decoded.id, role }, "_id role");
    } catch {
      return next(new Error("Could not load account"));
    }
    if (!socket.user) return next(new Error("Account not found"));
    next();
  };
}

module.exports = requireSocketRole;
