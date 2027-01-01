const { randomUUID } = require("crypto");
const config = require("../config/config");
const assistant = require("../services/farmerAssistant.service");
const { generateVector } = require("../services/ai.services");

// Keep the existing socket client's optional vector memory separate from HTTP chat.
function socketMemory(user, chat) {
  let questionVector;
  return {
    async recall(content) {
      try {
        const { queryMemory } = require("../services/vector.services");
        questionVector = await generateVector(content);
        const matches = await queryMemory({
          queryVector: questionVector,
          limit: 3,
          metadata: { user: { $eq: user }, chat: { $eq: chat } }
        });
        return matches.map(match => match.metadata.content).join("\n");
      } catch {
        return "";
      }
    },
    async save(content, reply) {
      if (!questionVector) return;
      const { createMemory } = require("../services/vector.services");
      await createMemory({
        messageId: randomUUID(), vectors: questionVector,
        metadata: { user, chat, content, role: "user" }
      });
      await createMemory({
        messageId: randomUUID(), vectors: await generateVector(reply),
        metadata: { user, chat, content: reply, role: "model" }
      });
    }
  };
}

function initializeAiSocket(io) {
  io.on("connection", socket => {
    socket.on("ai-message", async payload => {
      const user = String(socket.user._id);
      const chat = payload?.chat;
      try {
        const memory = config.PINECONE_API_KEY && chat ? socketMemory(user, chat) : null;
        const result = await assistant.ask(user, chat, payload?.content, memory?.recall);
        socket.emit("ai-response", { content: result.reply, chat: result.chat._id, role: "model" });
        memory?.save(payload.content, result.reply).catch(() => {
          console.warn("Could not save optional assistant memory");
        });
      } catch (error) {
        socket.emit("ai-error", {
          message: error instanceof assistant.AssistantError
            ? error.message : "Kisan Mitra is unavailable right now. Please try again."
        });
      }
    });
  });
}

module.exports = initializeAiSocket;
