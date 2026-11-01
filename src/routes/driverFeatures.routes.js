const express = require("express");
const driverRouter = express.Router();
const upload = require("../middlewares/upload.middlware");
const validateDriver = require("../middlewares/driverAuth.middleware");
const driverController = require("../controllers/driverFeatures.controller");

driverRouter.post("/application",validateDriver,upload.fields([
  { name: "licenseImage", maxCount: 1 },
  { name: "aadhaarImage", maxCount: 1 },
  { name: "driverImage", maxCount: 1 }
]),driverController.driverApplication);


module.exports = driverRouter;
