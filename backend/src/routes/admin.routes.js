const express = require("express");
const requireAdmin = require("../middlewares/requireAdmin");
const adminController = require("../controllers/admin.controller");
const validateAdmin = require("../middlewares/farmerAuth.middleware")

const adminRouter = express.Router();

// ---------- Public (login) ----------
adminRouter.post("/login", adminController.adminLogin);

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