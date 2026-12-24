const mongoose = require("mongoose");
const { logger } = require("./logger");

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not defined");

  logger.info({ msg: "Connecting to MongoDB..." });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    heartbeatFrequencyMS: 5000,
  });

  isConnected = true;
  logger.info({ msg: "✅ MongoDB connected", db: mongoose.connection.name });

  mongoose.connection.on("disconnected", () => {
    isConnected = false;
    logger.warn({ msg: "MongoDB disconnected" });
  });

  mongoose.connection.on("reconnected", () => {
    isConnected = true;
    logger.info({ msg: "MongoDB reconnected" });
  });
};

module.exports = connectDB;