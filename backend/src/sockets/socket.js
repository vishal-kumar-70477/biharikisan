const { Server } = require("socket.io");
const cookieParser = require("cookie-parser");
const buyerModel = require("../models/buyer.model");const requireSocketRole = require("./requireSocketRole");
const initializeAiSocket = require("./aiSocket");

let io;

function initializeSocket(server) {
  io = new Server(server);
  io.engine.use(cookieParser());

  io.use(requireSocketRole("seller", buyerModel));

  initializeAiSocket(io);
  return io;
}

function getIO() {
  if (!io) throw new Error("Socket.io has not been initialized");
  return io;
}

module.exports = { initializeSocket, getIO };
