const Account = require("../models/buyer.model");
const assistant = require("../services/farmerAssistant.service");

function handle(action) {
  return async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
      const user = req.user.id;
      if (!await Account.exists({ _id: user, role: "seller" })) {
        return res.status(403).json({ success: false, message: "Farmer account required." });
      }
      return res.json({ success: true, ...await action(req, user) });
    } catch (error) {
      if (error instanceof assistant.AssistantError) {
        return res.status(error.status).json({ success: false, message: error.message });
      }
      console.error("Farmer assistant unavailable", error.name);
      return res.status(503).json({
        success: false,
        message: "Kisan Mitra is unavailable right now. Please try again."
      });
    }
  };
}

exports.farmerAssistant = handle((req, user) =>
  assistant.ask(user, req.body?.chatId, req.body?.message)
);

exports.history = handle(async (req, user) => ({
  messages: await assistant.history(user, req.params.chatId)
}));
