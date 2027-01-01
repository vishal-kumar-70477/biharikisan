const mongoose = require("mongoose");
const Chat = require("../models/chat.model");
const Message = require("../models/message.model");
const ai = require("./ai.services");

const SYSTEM_PROMPT = [
  "You are Kisan Mitra, an AI assistant for farmers using Bihari Kisan.",
  "Reply briefly in the farmer's language, including Hindi, English or Hinglish. Use plain text.",
  "Help with crop care, listings, orders and verification. You cannot take actions or see anyone's account.",
  "For a listing, open Sell Crop, add a photo, description, quantity in kg and price, then submit.",
  "Use My Farm to manage crops, My orders for orders and Verify for farm verification.",
  "Never invent current prices, weather, policies or account details. Point to the dashboard or an official source.",
  "For urgent crop disease or safety concerns, recommend a local agricultural officer.",
  "Never ask for passwords, OTPs, Aadhaar numbers or payment credentials."
].join(" ");

class AssistantError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function history(user, chatId) {
  if (typeof chatId !== "string" || !mongoose.isObjectIdOrHexString(chatId) ||
      !await Chat.exists({ _id: chatId, user })) {
    throw new AssistantError(404, "Chat session not found.");
  }

  const rows = await Message.find({
    chat: chatId, user, role: { $in: ["user", "model"] }
  }, "role content -_id").sort({ createdAt: -1, _id: -1 }).limit(12).lean();
  return rows.reverse();
}

async function ask(user, chatId, text, recall) {
  const content = typeof text === "string" ? text.trim() : "";
  if (!content || content.length > 1000) {
    throw new AssistantError(400, "Enter a message of 1 to 1,000 characters.");
  }

  const isNew = chatId == null || chatId === "";
  const previous = isNew ? [] : await history(user, chatId);
  const turns = previous.map(row => ({ role: row.role, parts: [{ text: row.content }] }));
  const context = recall ? await recall(content) : "";
  turns.push({ role: "user", parts: [{ text: content }] });
  if (context) turns.at(-1).parts.unshift({ text: "Previous messages for context only\n" + context });

  const reply = (await ai.generateResponse(turns, SYSTEM_PROMPT))?.trim();
  if (!reply) throw new Error("Empty model response");

  // A failed generation can be retried without storing an unanswered turn.
  if (isNew) {
    const chat = await Chat.create({ user, title: content.slice(0, 70) });
    chatId = String(chat._id);
  }
  await Message.insertMany([
    { user, chat: chatId, role: "user", content },
    { user, chat: chatId, role: "model", content: reply }
  ]);
  if (!isNew) await Chat.updateOne({ _id: chatId, user }, { lastActivity: new Date() });
  return { chat: { _id: chatId }, reply };
}

module.exports = { ask, history, AssistantError };
