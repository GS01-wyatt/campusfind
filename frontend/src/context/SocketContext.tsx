import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";
import toast from "react-hot-toast";

const SocketContext = createContext<Socket | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("cf_token");
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      auth: { token },
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on("notification:new", (payload: { title: string }) => {
      toast(payload.title, { icon: "🔔" });
    });

    socket.on("announcement:new", (payload: { title: string }) => {
      toast(`📢 ${payload.title}`, { duration: 6000 });
    });

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);

  return <SocketContext.Provider value={socketRef.current}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
