import asyncHandler from "express-async-handler";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import { emitToUser, emitToChat, isUserOnline } from "../sockets/index.js";

// @desc Start or fetch a chat between current user and another user about an item
// @route POST /api/chats
export const startChat = asyncHandler(async (req, res) => {
  const { otherUserId, itemId, itemModel } = req.body;

  if (String(otherUserId) === String(req.user._id)) {
    res.status(400);
    throw new Error("You can't start a chat with yourself.");
  }

  let chat = await Chat.findOne({
    participants: { $all: [req.user._id, otherUserId] },
    item: itemId,
  });

  if (!chat) {
    chat = await Chat.create({
      participants: [req.user._id, otherUserId],
      item: itemId,
      itemModel,
    });
  }

  res.status(200).json({ success: true, chat });
});

// @desc List current user's chats, annotated with the other participant's online status
// @route GET /api/chats
export const listChats = asyncHandler(async (req, res) => {
  const chats = await Chat.find({ participants: req.user._id })
    .populate("participants", "name avatar")
    .populate("item")
    .sort({ lastMessageAt: -1 });

  const withPresence = chats.map((chat) => {
    const other = chat.participants.find((p) => String(p._id) !== String(req.user._id));
    return { ...chat.toObject(), otherParticipantOnline: other ? isUserOnline(other._id) : false };
  });

  res.status(200).json({ success: true, chats: withPresence });
});

// @desc Get messages in a chat (marks the other participant's messages as read)
// @route GET /api/chats/:id/messages
export const getMessages = asyncHandler(async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat || !chat.participants.some((p) => String(p) === String(req.user._id))) {
    res.status(403);
    throw new Error("Not authorized to view this chat.");
  }
  const messages = await Message.find({ chat: chat._id }).sort({ createdAt: 1 }).populate("sender", "name avatar");
  await Message.updateMany(
    { chat: chat._id, sender: { $ne: req.user._id }, status: { $ne: "read" } },
    { status: "read", read: true, readAt: new Date() }
  );
  emitToChat(chat._id.toString(), "chat:seen", { chatId: chat._id, userId: req.user._id, at: new Date() });
  res.status(200).json({ success: true, messages });
});

// @desc Send a message (text and/or an image attachment)
// @route POST /api/chats/:id/messages
export const sendMessage = asyncHandler(async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat || !chat.participants.some((p) => String(p) === String(req.user._id))) {
    res.status(403);
    throw new Error("Not authorized to message in this chat.");
  }

  const text = (req.body.text || "").trim();
  const image = req.file ? { url: req.file.path, publicId: req.file.filename } : undefined;

  if (!text && !image) {
    res.status(400);
    throw new Error("Message must contain text or an image.");
  }

  const recipient = chat.participants.find((p) => String(p) !== String(req.user._id));
  const status = recipient && isUserOnline(recipient) ? "delivered" : "sent";

  const message = await Message.create({
    chat: chat._id,
    sender: req.user._id,
    text,
    ...(image ? { image } : {}),
    status,
    ...(status === "delivered" ? { deliveredAt: new Date() } : {}),
  });

  chat.lastMessage = text || "📷 Photo";
  chat.lastMessageAt = new Date();
  await chat.save();

  const populated = await message.populate("sender", "name avatar");
  emitToChat(chat._id.toString(), "message:new", populated);

  if (recipient) {
    await Notification.create({
      user: recipient,
      type: "message",
      title: "New message",
      body: text ? text.slice(0, 80) : "Sent a photo",
      link: `/chat/${chat._id}`,
    });
    emitToUser(String(recipient), "notification:new", { title: "New message" });
  }

  res.status(201).json({ success: true, message: populated });
});
