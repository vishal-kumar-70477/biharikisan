const config = require("../config/config");

// Keep the optional AI dependency out of the marketplace startup path.
let client;
function getClient() {
  if (!config.GEMINI_API_KEY) throw new Error("Gemini is not configured");
  if (!client) {
    const { GoogleGenAI } = require("@google/genai");
    client = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
  }
  return client;
}

async function generateResponse(content, systemInstruction) {
  const response = await getClient().models.generateContent({
    model: config.GEMINI_MODEL,
    contents: content,
    config: {
      systemInstruction,
      maxOutputTokens: 1024,
      httpOptions: { timeout: 25000 },
    },
  });

  return response.text;
}

async function generateVector(content) {
  const response = await getClient().models.embedContent({
    model: "gemini-embedding-2",
    contents: content,
    config: {
      outputDimensionality: 768,
    },
  });
  return response.embeddings[0].values;
}
module.exports = { generateResponse, generateVector };

