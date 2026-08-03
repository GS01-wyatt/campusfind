import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Send, MessageSquare, Image as ImageIcon, Smile, Check, CheckCheck, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn, timeAgo } from "@/lib/utils";
import type { ChatT, Message } from "@/types";

const QUICK_EMOJIS = ["😀", "😂", "❤️", "👍", "🙏", "😢", "🎉", "😮", "🔥", "✅"];
const TYPING_IDLE_MS = 2000;

export default function Chat() {
  const { id } = useParams<{ id?: string }>();
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [typingUserId, setTypingUserId] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout>>();

  const { data: chats } = useQuery({
    queryKey: ["chats"],
    queryFn: async () => (await api.get("/chats")).data.chats as ChatT[],
  });

  // --- Presence: seed from the initial list, then track live online/offline events ---
  useEffect(() => {
    if (!socket) return;
    socket.emit("presence:get");
    const onList = ({ onlineUserIds }: { onlineUserIds: string[] }) => setOnlineIds(new Set(onlineUserIds));
    const onOnline = ({ userId }: { userId: string }) => setOnlineIds((prev) => new Set(prev).add(userId));
    const onOffline = ({ userId }: { userId: string }) =>
      setOnlineIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    socket.on("presence:list", onList);
    socket.on("presence:online", onOnline);
    socket.on("presence:offline", onOffline);
    return () => {
      socket.off("presence:list", onList);
      socket.off("presence:online", onOnline);
      socket.off("presence:offline", onOffline);
    };
  }, [socket]);

  // --- Join the active chat room, load history, mark as seen ---
  useEffect(() => {
    if (!id) return;
    api.get(`/chats/${id}/messages`).then((res) => setMessages(res.data.messages));
    socket?.emit("chat:join", id);
    socket?.emit("message:seen", { chatId: id, userId: user?._id });
    return () => {
      socket?.emit("chat:leave", id);
    };
  }, [id, socket, user?._id]);

  // --- Live message + status + typing + seen events ---
  useEffect(() => {
    if (!socket) return;
    const onNewMessage = (msg: Message) => {
      if (msg.chat === id) {
        setMessages((prev) => [...prev, msg]);
        socket.emit("message:delivered", { messageId: msg._id, chatId: id });
        if (msg.sender._id !== user?._id) socket.emit("message:seen", { chatId: id, userId: user?._id });
      }
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    };
    const onStatus = ({ messageId, status }: { messageId: string; status: Message["status"] }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, status } : m)));
    };
    const onSeen = ({ chatId }: { chatId: string }) => {
      if (chatId === id) setMessages((prev) => prev.map((m) => (m.sender._id === user?._id ? { ...m, status: "read" } : m)));
    };
    const onTyping = ({ chatId, userId }: { chatId: string; userId: string }) => {
      if (chatId === id && userId !== user?._id) setTypingUserId(userId);
    };
    const onStopTyping = ({ chatId, userId }: { chatId: string; userId: string }) => {
      if (chatId === id && userId === typingUserId) setTypingUserId(null);
    };

    socket.on("message:new", onNewMessage);
    socket.on("message:status", onStatus);
    socket.on("chat:seen", onSeen);
    socket.on("chat:typing", onTyping);
    socket.on("chat:stop_typing", onStopTyping);
    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("message:status", onStatus);
      socket.off("chat:seen", onSeen);
      socket.off("chat:typing", onTyping);
      socket.off("chat:stop_typing", onStopTyping);
    };
  }, [socket, id, user?._id, queryClient, typingUserId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleTyping = (value: string) => {
    setText(value);
    if (!socket || !id) return;
    socket.emit("chat:typing", { chatId: id, userId: user?._id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("chat:stop_typing", { chatId: id, userId: user?._id });
    }, TYPING_IDLE_MS);
  };

  const sendMessage = async () => {
    if ((!text.trim() && !pendingImage) || !id) return;
    const formData = new FormData();
    if (text.trim()) formData.append("text", text.trim());
    if (pendingImage) formData.append("image", pendingImage);
    setText("");
    setPendingImage(null);
    setShowEmoji(false);
    await api.post(`/chats/${id}/messages`, formData, { headers: { "Content-Type": "multipart/form-data" } });
  };

  const activeChat = chats?.find((c) => c._id === id);
  const otherUser = activeChat?.participants.find((p) => p._id !== user?._id);
  const otherIsOnline = otherUser ? onlineIds.has(otherUser._id) : false;

  const StatusTick = ({ status }: { status: Message["status"] }) => {
    if (status === "read") return <CheckCheck className="h-3.5 w-3.5 text-found" />;
    if (status === "delivered") return <CheckCheck className="h-3.5 w-3.5 text-mist" />;
    return <Check className="h-3.5 w-3.5 text-mist" />;
  };

  return (
    <div className="grid h-[calc(100vh-8rem)] grid-cols-1 gap-4 md:grid-cols-3">
      <Card className="glass overflow-y-auto p-2 md:col-span-1">
        <div className="p-2 text-sm font-semibold">Conversations</div>
        {chats?.length ? (
          chats.map((c) => {
            const other = c.participants.find((p) => p._id !== user?._id);
            const isOnline = other ? onlineIds.has(other._id) : false;
            return (
              <button
                key={c._id}
                onClick={() => navigate(`/chat/${c._id}`)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg p-2.5 text-left hover:bg-secondary",
                  c._id === id && "bg-secondary"
                )}
              >
                <div className="relative">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-lamplight/20 text-sm font-medium text-lamplight">
                    {other?.name?.[0] || "?"}
                  </div>
                  {isOnline && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-found" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{other?.name || "User"}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.lastMessage || "No messages yet"}</p>
                </div>
                <span className="shrink-0 text-xs text-mist">{timeAgo(c.lastMessageAt)}</span>
              </button>
            );
          })
        ) : (
          <p className="p-3 text-sm text-muted-foreground">No conversations yet. Start one from an item's details page.</p>
        )}
      </Card>

      <Card className="glass flex flex-col md:col-span-2">
        {id ? (
          <>
            <div className="flex items-center gap-2 border-b border-border p-4">
              <div className="min-w-0 flex-1">
                <p className="font-display font-semibold">{otherUser?.name || "Conversation"}</p>
                <p className="text-xs text-muted-foreground">
                  {activeChat?.item ? `Re: ${activeChat.item.title} · ` : ""}
                  <span className={otherIsOnline ? "text-found" : "text-mist"}>{otherIsOnline ? "Online" : "Offline"}</span>
                </p>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => {
                const mine = m.sender._id === user?._id;
                return (
                  <motion.div
                    key={m._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex", mine ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[75%] space-y-1 rounded-2xl px-4 py-2 text-sm",
                        mine ? "bg-lamplight text-ink" : "bg-secondary"
                      )}
                    >
                      {m.image?.url && (
                        <img src={m.image.url} alt="Shared" className="max-h-56 rounded-lg object-cover" loading="lazy" />
                      )}
                      {m.text && <p>{m.text}</p>}
                      <div className={cn("flex items-center gap-1 text-[10px] opacity-70", mine ? "justify-end" : "justify-start")}>
                        {timeAgo(m.createdAt)}
                        {mine && <StatusTick status={m.status} />}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              <AnimatePresence>
                {typingUserId && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs text-mist">
                    {otherUser?.name || "They"} {"is typing..."}
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={bottomRef} />
            </div>

            {pendingImage && (
              <div className="flex items-center gap-2 border-t border-border px-3 pt-3">
                <img src={URL.createObjectURL(pendingImage)} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <Button variant="ghost" size="icon" onClick={() => setPendingImage(null)} aria-label="Remove image">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="relative flex items-center gap-2 border-t border-border p-3">
              {showEmoji && (
                <div className="absolute bottom-14 left-3 z-10 flex flex-wrap gap-1 rounded-xl border border-border bg-card p-2 shadow-lg">
                  {QUICK_EMOJIS.map((e) => (
                    <button
                      key={e}
                      className="rounded p-1 text-lg hover:bg-secondary"
                      onClick={() => setText((t) => t + e)}
                      type="button"
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}
              <Button type="button" variant="ghost" size="icon" onClick={() => setShowEmoji((s) => !s)} aria-label="Emoji picker">
                <Smile className="h-4 w-4" />
              </Button>
              <label className="cursor-pointer">
                <ImageIcon className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setPendingImage(e.target.files?.[0] || null)} />
              </label>
              <Input
                value={text}
                onChange={(e) => handleTyping(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type a message..."
              />
              <Button size="icon" onClick={sendMessage} aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <EmptyState icon={MessageSquare} title="Select a conversation" description="Choose a chat from the list to start messaging." />
        )}
      </Card>
    </div>
  );
}
