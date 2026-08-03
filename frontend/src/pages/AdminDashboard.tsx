import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Users, PackageSearch, ShieldCheck, TrendingUp, Ban, Trash2, Megaphone, Download, CheckCircle2, XCircle,
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { VirtualizedList } from "@/components/shared/VirtualizedList";
import { timeAgo } from "@/lib/utils";
import type { AdminStats } from "@/types";

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => (await api.get("/admin/stats")).data.stats as AdminStats,
  });

  const { data: users } = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await api.get("/admin/users")).data.users });
  const { data: allItems } = useQuery({ queryKey: ["admin-items"], queryFn: async () => (await api.get("/admin/items")).data });
  const { data: claims } = useQuery({ queryKey: ["admin-claims"], queryFn: async () => (await api.get("/claims")).data.claims });
  const { data: announcements } = useQuery({ queryKey: ["admin-announcements"], queryFn: async () => (await api.get("/admin/announcements")).data.announcements });

  const [announcement, setAnnouncement] = useState({ title: "", body: "" });

  const toggleBan = async (id: string) => {
    await api.put(`/admin/users/${id}/ban`);
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    toast.success("User status updated.");
  };

  const deleteItem = async (type: "lost" | "found", id: string) => {
    await api.delete(`/admin/items/${type}/${id}`);
    queryClient.invalidateQueries({ queryKey: ["admin-items"] });
    toast.success("Item removed.");
  };

  const reviewClaim = async (id: string, status: string) => {
    await api.put(`/claims/${id}/review`, { status });
    queryClient.invalidateQueries({ queryKey: ["admin-claims"] });
    toast.success(`Claim marked as ${status.replace("_", " ")}.`);
  };

  const postAnnouncement = async () => {
    if (!announcement.title || !announcement.body) return toast.error("Title and body are required.");
    await api.post("/admin/announcements", announcement);
    setAnnouncement({ title: "", body: "" });
    queryClient.invalidateQueries({ queryKey: ["admin-announcements"] });
    toast.success("Announcement posted to all users.");
  };

  const exportPdf = async () => {
    const res = await api.get("/admin/export/pdf", { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = "campusfind-report.pdf";
    link.click();
  };

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Admin dashboard</h1>
          <p className="text-muted-foreground">Moderate items, review claims, and manage the community.</p>
        </div>
        <Button variant="outline" onClick={exportPdf}><Download className="h-4 w-4" /> Export report</Button>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
        ) : (
          <>
            <StatCard label="Total lost" value={stats?.totalLost ?? 0} icon={PackageSearch} tone="lost" />
            <StatCard label="Total found" value={stats?.totalFound ?? 0} icon={PackageSearch} tone="found" delay={0.05} />
            <StatCard label="Returned" value={stats?.totalReturned ?? 0} icon={CheckCircle2} tone="lamplight" delay={0.1} />
            <StatCard label="Pending claims" value={stats?.pendingClaims ?? 0} icon={ShieldCheck} delay={0.15} />
            <StatCard label="Success rate" value={`${stats?.successRate ?? 0}%`} icon={TrendingUp} delay={0.2} />
          </>
        )}
      </div>

      <Tabs defaultValue="claims">
        <TabsList>
          <TabsTrigger value="claims">Claims</TabsTrigger>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>

        <TabsContent value="claims">
          <Card className="glass">
            <CardHeader><CardTitle>Pending & recent claims</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {claims?.length ? (
                claims.map((c: any) => (
                  <div key={c._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium">{c.item?.title || "Deleted item"}</p>
                      <p className="text-xs text-muted-foreground">
                        by {c.claimant?.name} · {timeAgo(c.createdAt)} · <span className="capitalize">{c.status.replace("_", " ")}</span>
                      </p>
                    </div>
                    {["pending", "under_review"].includes(c.status) && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => reviewClaim(c._id, "under_review")}>Review</Button>
                        <Button size="sm" onClick={() => reviewClaim(c._id, "returned")}><CheckCircle2 className="h-3.5 w-3.5" /> Approve & return</Button>
                        <Button size="sm" variant="destructive" onClick={() => reviewClaim(c._id, "rejected")}><XCircle className="h-3.5 w-3.5" /> Reject</Button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No claims yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items">
          <Card className="glass">
            <CardHeader><CardTitle>Manage items</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[...(allItems?.lost || []).map((i: any) => ({ ...i, type: "lost" })), ...(allItems?.found || []).map((i: any) => ({ ...i, type: "found" }))]
                .slice(0, 20)
                .map((item) => (
                  <div key={item._id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium">{item.title} <span className="ml-1 text-xs capitalize text-mist">({item.type})</span></p>
                      <p className="text-xs text-muted-foreground">by {item.reportedBy?.name} · {item.category}</p>
                    </div>
                    <Button size="sm" variant="destructive" onClick={() => deleteItem(item.type, item._id)}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                  </div>
                ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="glass">
            <CardHeader><CardTitle>Manage users {users?.length ? `(${users.length})` : ""}</CardTitle></CardHeader>
            <CardContent>
              {users?.length ? (
                <VirtualizedList
                  items={users}
                  itemHeight={72}
                  height={Math.min(72 * 8, users.length * 72)}
                  renderItem={(u: any) => (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-lamplight/20 text-sm font-medium text-lamplight">
                          {u.name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{u.name} <span className="ml-1 text-xs capitalize text-mist">({u.role})</span></p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                      <Button size="sm" variant={u.isBanned ? "outline" : "destructive"} onClick={() => toggleBan(u._id)}>
                        <Ban className="h-3.5 w-3.5" /> {u.isBanned ? "Unban" : "Ban"}
                      </Button>
                    </div>
                  )}
                />
              ) : (
                <p className="text-sm text-muted-foreground">No users yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="announcements">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="glass">
              <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4" /> Post announcement</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Title" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} />
                <Textarea placeholder="Message" rows={4} value={announcement.body} onChange={(e) => setAnnouncement({ ...announcement, body: e.target.value })} />
                <Button onClick={postAnnouncement}>Broadcast to all users</Button>
              </CardContent>
            </Card>
            <Card className="glass">
              <CardHeader><CardTitle>Past announcements</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {announcements?.map((a: any) => (
                  <div key={a._id} className="rounded-lg border border-border p-3">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.body}</p>
                    <p className="mt-1 text-xs text-mist">{timeAgo(a.createdAt)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
