const express = require("express");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const adminModel = require("../models/admin.model");
const adminController = require("../controllers/admin.controller");
const validateAdmin = require("../middlewares/farmerAuth.middleware")

const adminRouter = express.Router();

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

// admin object har page ko chahiye (header mein naam/email dikhta hai)
const adminInfo = (req) => ({
  fullName: req.admin?.fullName || "Admin",
  email: req.admin?.email || "",
  role: req.admin?.role || "admin",
});

const page = (view, extra = {}) => (req, res) =>
  res.render(view, { admin: adminInfo(req), ...extra });

// ---------- Public (login) ----------
adminRouter.post("/login", adminController.adminLogin);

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

// ---------- Farmer verification API ----------
adminRouter.get("/applications", requireAdmin, adminController.listFarmerApplications);
adminRouter.get("/applications/:id", requireAdmin, adminController.getFarmerApplication);
adminRouter.patch("/applications/:id/approve", requireAdmin, (req, res) => adminController.decideFarmerApplication(req, res, "approved"));
adminRouter.patch("/applications/:id/reject", requireAdmin, (req, res) => adminController.decideFarmerApplication(req, res, "rejected"));

// ---------- Driver verification API ----------
adminRouter.get("/driver-applications", requireAdmin, adminController.listDriverApplications);
adminRouter.get("/driver-applications/:id", requireAdmin, adminController.getDriverApplication);
adminRouter.patch("/driver-applications/:id/approve", requireAdmin, (req, res) => adminController.decideDriverApplication(req, res, "approved"));
adminRouter.patch("/driver-applications/:id/reject", requireAdmin, (req, res) => adminController.decideDriverApplication(req, res, "rejected"));

adminRouter.post("/application/approval/:sellerId", validateAdmin, adminController.applicationApproval);

module.exports = adminRouter;