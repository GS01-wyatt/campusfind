import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import { api } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { timeAgo } from "@/lib/utils";
import type { AdminStats } from "@/types";

const COLORS = ["#F2A93B", "#2FBFA4", "#EF6F5B", "#8A8AA3", "#6C63FF", "#FF9F1C"];

export default function Analytics() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => (await api.get("/admin/stats")).data.stats as AdminStats,
  });

  if (isLoading || !stats) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold">Analytics</h1>
        <p className="text-muted-foreground">Trends and hotspot data across your campus.</p>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass">
          <CardHeader><CardTitle>Monthly reports (lost vs. found)</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyGraph}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e5e5" }} />
                <Legend />
                <Bar dataKey="lost" fill="#EF6F5B" radius={[6, 6, 0, 0]} name="Lost" />
                <Bar dataKey="found" fill="#2FBFA4" radius={[6, 6, 0, 0]} name="Found" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader><CardTitle>Campus heatmap — reports by building</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.campusHeatmap}
                  dataKey="count"
                  nameKey="building"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {stats.campusHeatmap.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e5e5" }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="glass">
        <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {stats.recentActivity.map((a, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
              <span>{a.text}</span>
              <span className="text-xs text-mist">{timeAgo(a.at)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
