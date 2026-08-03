import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "../models/Message.js";

let io;
// Map of userId -> Set of socket ids, so a user can be connected on multiple tabs/devices
const userSockets = new Map();

export const isUserOnline = (userId) => userSockets.has(String(userId)) && userSockets.get(String(userId)).size > 0;
export const getOnlineUserIds = () => Array.from(userSockets.keys());

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || "*", credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(); // allow anonymous connections for public broadcasts
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next();
    }
  });

  io.on("connection", (socket) => {
    if (socket.userId) {
      const wasOffline = !userSockets.has(socket.userId);
      if (!userSockets.has(socket.userId)) userSockets.set(socket.userId, new Set());
      userSockets.get(socket.userId).add(socket.id);

      if (wasOffline) {
        io.emit("presence:online", { userId: socket.userId });
      }
      // Let the newly-connected client know who else is currently online
      socket.emit("presence:list", { onlineUserIds: getOnlineUserIds() });
    }

    socket.on("presence:get", () => {
      socket.emit("presence:list", { onlineUserIds: getOnlineUserIds() });
    });

    socket.on("chat:join", (chatId) => socket.join(`chat:${chatId}`));
    socket.on("chat:leave", (chatId) => socket.leave(`chat:${chatId}`));

    socket.on("chat:typing", ({ chatId, userId }) => {
      socket.to(`chat:${chatId}`).emit("chat:typing", { chatId, userId });
    });
    socket.on("chat:stop_typing", ({ chatId, userId }) => {
      socket.to(`chat:${chatId}`).emit("chat:stop_typing", { chatId, userId });
    });

    // Recipient's client acks that it actually received a message while the
    // chat window may not even be open yet -> "delivered" (one tick further
    // than "sent", one short of "read").
    socket.on("message:delivered", async ({ messageId, chatId }) => {
      try {
        const message = await Message.findOneAndUpdate(
          { _id: messageId, status: "sent" },
          { status: "delivered", deliveredAt: new Date() },
          { new: true }
        );
        if (message) io.to(`chat:${chatId}`).emit("message:status", { messageId, status: "delivered" });
      } catch {
        // Non-critical — status just won't advance past "sent" for this message
      }
    });

    // Recipient's client has the chat open and has actually seen the message -> "read"
    socket.on("message:seen", async ({ chatId, userId }) => {
      try {
        await Message.updateMany(
          { chat: chatId, sender: { $ne: userId }, status: { $ne: "read" } },
          { status: "read", read: true, readAt: new Date() }
        );
        io.to(`chat:${chatId}`).emit("chat:seen", { chatId, userId, at: new Date() });
      } catch {
        // Non-critical
      }
    });

    socket.on("disconnect", () => {
      if (socket.userId && userSockets.has(socket.userId)) {
        userSockets.get(socket.userId).delete(socket.id);
        if (userSockets.get(socket.userId).size === 0) {
          userSockets.delete(socket.userId);
          io.emit("presence:offline", { userId: socket.userId, lastSeen: new Date() });
        }
      }
    });
  });

  return io;
};

export const emitToUser = (userId, event, payload) => {
  if (!io) return;
  const sockets = userSockets.get(String(userId));
  if (!sockets) return;
  sockets.forEach((id) => io.to(id).emit(event, payload));
};

export const emitToChat = (chatId, event, payload) => {
  if (!io) return;
  io.to(`chat:${chatId}`).emit(event, payload);
};

export const emitBroadcast = (event, payload) => {
  if (!io) return;
  io.emit(event, payload);
};

export const getIO = () => io;
