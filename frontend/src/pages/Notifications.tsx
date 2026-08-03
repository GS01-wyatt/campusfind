import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Bell, BellOff, Check } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo, cn } from "@/lib/utils";
import type { Notification } from "@/types";

const typeIcon: Record<string, string> = {
  claim_update: "🛡️",
  new_match: "✨",
  message: "💬",
  announcement: "📢",
  system: "⚙️",
};

export default function Notifications() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get("/notifications")).data.notifications as Notification[],
  });

  const markRead = async (id: string) => {
    await api.put(`/notifications/${id}/read`);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markAllRead = async () => {
    await api.put("/notifications/read-all");
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Claim updates, matches, and messages — all in one place.</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead}>
          <Check className="h-4 w-4" /> Mark all read
        </Button>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
        ) : data?.length ? (
          data.map((n, i) => (
            <motion.div key={n._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card
                className={cn("flex items-center justify-between gap-4 p-4", !n.read && "border-lamplight/40 bg-lamplight/5")}
              >
                <Link to={n.link || "#"} onClick={() => !n.read && markRead(n._id)} className="flex flex-1 items-center gap-3">
                  <span className="text-xl">{typeIcon[n.type] || "🔔"}</span>
                  <div>
                    <p className="text-sm font-medium">{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                    <p className="mt-0.5 text-xs text-mist">{timeAgo(n.createdAt)}</p>
                  </div>
                </Link>
                {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-lamplight" />}
              </Card>
            </motion.div>
          ))
        ) : (
          <EmptyState icon={BellOff} title="No notifications yet" description="You'll see claim updates and matches here." />
        )}
      </div>
    </div>
  );
}
