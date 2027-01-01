const { Pinecone } = require("@pinecone-database/pinecone");
const config = require("../config/config");

const pc = new Pinecone({
  apiKey: config.PINECONE_API_KEY,
});

const kisanMitra = pc.Index("cohort-chat-gpt-vectors");

async function createMemory({ vectors, metadata, messageId }) {
  await kisanMitra.upsert({
    records: [
      {
        id: messageId,
        values: vectors,
        metadata,
      },
    ],
  });
}

async function queryMemory({ queryVector, limit = 5, metadata }) {
  const data = await kisanMitra.query({
    vector: queryVector,
    topK: limit,
    filter: metadata || undefined,
    includeMetadata: true,
  });

  return data.matches;
}

module.exports = {
  createMemory,
  queryMemory,
};