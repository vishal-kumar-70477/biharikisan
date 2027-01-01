const chatModel = require("../models/chat.model");

async function authChat(req, res) {
  const { title } = req.body;
  const user = req.user;
  const chat = await chatModel.create({
    user: user.id,
    title,
  });
  res.status(200).json({
    message: " Chat is Createed",
    chat: {
      _id: chat.id,
      title: chat.title,
      lastActivity: chat.lastActivity,
      user: chat.user,
    },
  });
}

module.exports = { authChat };
