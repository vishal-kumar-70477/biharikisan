const express = require("express");
const adminRouter = express.Router();
const adminController = require("../controllers/admin.controller");

adminRouter.post("/login",adminController.adminLogin);


module.exports = adminRouter;