const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

// This suite runs in its own test process, without production credentials or network services.
const config = {
  JWT_SECRET_KEY: "local-test-only", IMAGEKIT_PRIVATE_KEY: "test", EMAIL_API_KEY: "test",
  GEMINI_API_KEY: "local-test-only", GEMINI_MODEL: "test-model"
};
const configPath = require.resolve("../src/config/config");
require.cache[configPath] = { exports: config, loaded: true, filename: configPath };
const dbPath = require.resolve("../src/config/db");
require.cache[dbPath] = { exports: async () => {}, loaded: true, filename: dbPath };
const accounts = require("../src/models/buyer.model");
const chats = require("../src/models/chat.model");
const messages = require("../src/models/message.model");
const ai = require("../src/services/ai.services");
const app = require("../src/app");
const farmer = "0123456789abcdef01234567";
const other = "0123456789abcdef01234568";
const chat = "0123456789abcdef01234569";
const endpoint = "/biharikisan/seller/ai-chat";
let server, base;

before(async () => {
  accounts.exists = async ({ _id, role }) => role === "seller" && [farmer, other].includes(_id);
  accounts.findOne = async filter => await accounts.exists(filter)
    ? { fullName: "Test Farmer", address: { village: "Patna" } } : null;
  chats.exists = async ({ _id, user }) => _id === chat && user === farmer;
  await new Promise(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
  base = "http://127.0.0.1:" + server.address().port;
});

after(() => server?.close());

function request(url, body, role = "seller", id = farmer) {
  const headers = { "Content-Type": "application/json" };
  if (role) headers.Cookie = "refreshToken=" + jwt.sign({ id, role }, config.JWT_SECRET_KEY);
  return fetch(base + url, {
    method: body === undefined ? "GET" : "POST", headers,
    body: JSON.stringify(body), redirect: "manual"
  });
}

test("only a current farmer can load the widget and use the API", async () => {
  for (const page of ["/farmerDash", "/farmerProduct", "/farmer/allproduct", "/farmerOrders", "/farmerVerification"]) {
    const response = await request(page);
    assert.equal(response.status, 200);
    assert.equal((await response.text()).match(/id="farmerAssistantFab"/g)?.length, 1);
    assert.equal((await request(page, undefined, "buyer")).status, 302);
  }
  for (const role of ["buyer", "driver", "admin", null]) {
    assert.equal((await request(endpoint, { message: "Hello" }, role)).status, role ? 403 : 401);
    assert.equal((await request(endpoint + "/" + chat, undefined, role)).status, role ? 403 : 401);
  }
  assert.equal((await request(endpoint, { message: "Hello" }, "seller", chat)).status, 403);
});

test("invalid input and foreign chats are rejected before AI generation", async () => {
  for (const message of [" ", 42, "x".repeat(1001)]) {
    assert.equal((await request(endpoint, { message })).status, 400);
  }
  for (const chatId of ["invalid", chat]) {
    assert.equal((await request(endpoint, { message: "Hello", chatId }, "seller", other)).status, 404);
    assert.equal((await request(endpoint + "/" + chatId, undefined, "seller", other)).status, 404);
  }
});

test("the socket also checks ownership before reading or writing messages", async t => {
  const generate = t.mock.method(ai, "generateResponse", async () => "Unexpected");
  const events = [];
  let handleMessage;
  const socket = {
    user: { _id: other },
    on: (event, listener) => { if (event === "ai-message") handleMessage = listener; },
    emit: event => events.push(event)
  };
  require("../src/sockets/aiSocket")({ on: (event, connect) => connect(socket) });
  await handleMessage({ chat, content: "Hello" });
  assert.deepEqual(events, ["ai-error"]);
  assert.equal(generate.mock.callCount(), 0);
});

test("the Gemini adapter sends the system instructions separately and reads the reply", async t => {
  let payload;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    payload = JSON.parse(options.body);
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "Namaste" }] } }] });
  });
  const turns = [{ role: "user", parts: [{ text: "Hi" }] }];
  assert.equal(await ai.generateResponse(turns, "Test instructions"), "Namaste");
  assert.equal(payload.systemInstruction.parts[0].text, "Test instructions");
  assert.deepEqual(payload.contents, turns);
});

test("messages are stored in pairs and follow-ups use only the owner's recent history", async t => {
  const rows = [];
  t.mock.method(chats, "create", async ({ user }) => {
    assert.equal(user, farmer);
    return { _id: chat };
  });
  t.mock.method(chats, "updateOne", async filter => assert.deepEqual(filter, { user: farmer, _id: chat }));
  t.mock.method(messages, "insertMany", async pair => rows.push(...pair));
  t.mock.method(messages, "find", filter => {
    assert.equal(filter.user, farmer);
    assert.equal(filter.chat, chat);
    return {
      sort() { return this; },
      limit(n) { assert.equal(n, 12); return this; },
      lean: async () => rows.map(({ content, role }) => ({ content, role })).reverse()
    };
  });
  const generate = t.mock.method(ai, "generateResponse", async () => "Answer");
  const first = await request(endpoint, { message: "  नमस्ते  " });
  assert.deepEqual(await first.json(), { success: true, chat: { _id: chat }, reply: "Answer" });
  assert.deepEqual(rows.map(row => row.role), ["user", "model"]);
  assert.ok(rows.every(row => row.chat === chat && row.user === farmer));
  const history = await request(endpoint + "/" + chat);
  assert.match(history.headers.get("cache-control"), /no-store/);
  assert.deepEqual((await history.json()).messages.map(row => row.content), ["नमस्ते", "Answer"]);
  assert.equal((await request(endpoint, { message: "Next", chatId: chat })).status, 200);
  const [contents, instruction] = generate.mock.calls[1].arguments;
  assert.match(instruction, /Kisan Mitra/);
  assert.deepEqual(contents.map(turn => turn.parts[0].text), ["नमस्ते", "Answer", "Next"]);
});

test("failed generation returns a safe error and does not persist a partial turn", async t => {
  const create = t.mock.method(chats, "create", async () => ({}));
  const insert = t.mock.method(messages, "insertMany", async () => {});
  t.mock.method(ai, "generateResponse", async () => { throw new Error("private provider error"); });
  const response = await request(endpoint, { message: "Test" });
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /private provider error/);
  assert.equal(create.mock.callCount() + insert.mock.callCount(), 0);
});
