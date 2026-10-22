const express = require("express");

const sellerRouter = express.Router();

const sellerController = require("../controllers/farmerFeatures.controller");

const validateToken = require("../middlewares/farmerAuth.middleware");

const upload = require("../middlewares/upload.middlware");

sellerRouter.post("/application",validateToken,upload.fields([
  { name: "aadharCard", maxCount: 1 },
  { name: "farmDocument", maxCount: 1 },
  { name: "farmerPhoto", maxCount: 1 },
  {name:"farmerHousePhoto",maxCount:1}
]),sellerController.sellerApplication);


module.exports = sellerRouter;