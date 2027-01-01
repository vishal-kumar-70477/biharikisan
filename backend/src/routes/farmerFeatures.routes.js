const express = require("express");

const sellerRouter = express.Router();

const sellerController = require("../controllers/farmerFeatures.controller");
const assistantController = require("../controllers/farmerAssistant.controller");

const validateToken = require("../middlewares/farmerAuth.middleware");

const upload = require("../middlewares/upload.middlware");

sellerRouter.get("/application/status", validateToken, sellerController.getSellerApplicationStatus);

sellerRouter.post("/application",validateToken,upload.fields([
  { name: "aadharCard", maxCount: 1 },
  { name: "farmDocument", maxCount: 1 },
  { name: "farmerPhoto", maxCount: 1 },
  {name:"farmerHousePhoto",maxCount:1}
]),sellerController.sellerApplication);

sellerRouter.get("/orders",validateToken,sellerController.getMyOrders);

sellerRouter.post("/updateOrderStatus",validateToken,sellerController.updateOrderStatus);
sellerRouter.post("/ai-chat", validateToken, assistantController.farmerAssistant);
sellerRouter.get("/ai-chat/:chatId", validateToken, assistantController.history);



module.exports = sellerRouter;
