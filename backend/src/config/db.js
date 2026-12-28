const mongoose = require("mongoose");
const config = require("./config");

let pending;

async function connectDb() {
    if (mongoose.connection.readyState === 1) {
        return mongoose;
    }

    if (!pending) {
        pending = mongoose.connect(config.MONGO_URI, {
            serverSelectionTimeoutMS: 7000
        })
        .then(client => {
            console.log("MongoDB connected successfully");
            return client;
        })
        .catch(error => {
            console.error("MongoDB connection failed:", error.name, error.code);
            throw error;
        })
        .finally(() => {
            pending = undefined;
        });
    }

    return pending;
}

module.exports = connectDb;