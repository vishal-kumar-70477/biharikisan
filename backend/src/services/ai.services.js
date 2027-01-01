const { GoogleGenAI } = require("@google/genai");
const config = require("../config/config");

const ai = config.GEMINI_API_KEY && new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

async function generateResponse(content, systemInstruction) {
  if (!ai) throw new Error("Gemini is not configured");
  const response = await ai.models.generateContent({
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
  if (!ai) throw new Error("Gemini is not configured");
  const response = await ai.models.embedContent({
    model: "gemini-embedding-2",
    contents: content,
    config: {
      outputDimensionality: 768,
    },
  });
  return response.embeddings[0].values;
}
module.exports = { generateResponse, generateVector };

