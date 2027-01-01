const express = require("express");
const validateToken = require("../middlewares/farmerAuth.middleware");
const chatController = require("../controllers/chat.controller");

const router = express.Router();

router.post("/chat", validateToken, chatController.authChat);

module.exports = router;
