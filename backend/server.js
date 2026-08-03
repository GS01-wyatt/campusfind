// import dotenv from "dotenv";
// import http from "http";
// import app from "./app.js";
// import connectDB from "./src/config/db.js";
// import { initSocket } from "./src/sockets/index.js";

// dotenv.config();
// connectDB();

// const server = http.createServer(app);

// // --- Socket.IO ---
// initSocket(server);

// const PORT = process.env.PORT || 5000;
// server.listen(PORT, () => {
//   console.log(`[server] CampusFind API listening on port ${PORT} (${process.env.NODE_ENV || "development"})`);
// });

// process.on("unhandledRejection", (err) => {
//   console.error(`[unhandledRejection] ${err.message}`);
// });

import dotenv from "dotenv";
dotenv.config();

import express from "express";
import connectDB from "./src/config/db.js";

const app = express();

// Debug: Check if MONGO_URI is loaded
console.log("MONGO_URI:", process.env.MONGO_URI);

app.use(express.json());

// Connect to MongoDB
connectDB();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});