import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { PackageSearch, Search as SearchIcon, CheckCircle2, Clock, TrendingUp, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { timeAgo } from "@/lib/utils";

export default function Dashboard() {
  const { user } = useAuth();

  const { data: myClaims, isLoading: claimsLoading } = useQuery({
    queryKey: ["my-claims"],
    queryFn: async () => (await api.get("/claims/mine")).data.claims,
  });

  const { data: notifications } = useQuery({
    queryKey: ["notifications-preview"],
    queryFn: async () => (await api.get("/notifications")).data.notifications,
  });

  const pendingClaims = myClaims?.filter((c: any) => ["pending", "under_review"].includes(c.status)).length ?? 0;
  const returnedCount = myClaims?.filter((c: any) => c.status === "returned").length ?? 0;

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-muted-foreground">Here's what's happening with your reports and claims.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link to="/report/found"><PackageSearch className="h-4 w-4" /> Report found</Link></Button>
          <Button asChild><Link to="/report/lost"><Plus className="h-4 w-4" /> Report lost</Link></Button>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My reputation" value={user?.reputationPoints ?? 0} icon={TrendingUp} tone="lamplight" />
        <StatCard label="Items I've returned" value={user?.itemsReturned ?? 0} icon={CheckCircle2} tone="found" delay={0.05} />
        <StatCard label="Pending claims" value={pendingClaims} icon={Clock} tone="lost" delay={0.1} />
        <StatCard label="Bookmarked items" value={user?.bookmarks?.length ?? 0} icon={SearchIcon} delay={0.15} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="glass lg:col-span-2">
          <CardHeader><CardTitle>My claims</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {claimsLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)
            ) : myClaims?.length ? (
              myClaims.slice(0, 5).map((c: any) => (
                <Link
                  key={c._id}
                  to={`/claims/${c._id}`}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:bg-secondary"
                >
                  <span className="line-clamp-1">{c.item?.title || "Item"}</span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs capitalize">{c.status.replace("_", " ")}</span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">You haven't submitted any claims yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader><CardTitle>Recent notifications</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {notifications?.length ? (
              notifications.slice(0, 5).map((n: any) => (
                <div key={n._id} className="rounded-lg border border-border p-3 text-sm">
                  <p className="font-medium">{n.title}</p>
                  <p className="mt-0.5 text-xs text-mist">{timeAgo(n.createdAt)}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">You're all caught up.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
