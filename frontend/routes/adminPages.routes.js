const express = require("express");
const adminRouter = express.Router();
const requireAdmin = require("../../backend/src/middlewares/requireAdmin");

const adminInfo = (req) => ({
  fullName: req.admin?.fullName || "Admin",
  email: req.admin?.email || "",
  role: req.admin?.role || "admin",
});

const page = (view, extra = {}) => (req, res) =>
  res.render(view, { admin: adminInfo(req), ...extra });

// ---------- Protected pages ----------
adminRouter.get("/dashboard",           requireAdmin, page("admin/adminDashboard"));
adminRouter.get("/farmer-verification", requireAdmin, page("admin/farmerVerification"));
adminRouter.get("/driver-verification", requireAdmin, page("admin/driverVerification"));
adminRouter.get("/buyers",              requireAdmin, page("admin/buyerManagement"));

["users", "products", "orders", "deliveries", "payments", "complaints",
 "activity-logs", "notifications", "reports", "settings", "profile"
].forEach((section) =>
  adminRouter.get("/" + section, requireAdmin, page("admin/adminSection", { section }))
);

module.exports = adminRouter;
