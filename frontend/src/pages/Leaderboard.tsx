import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Trophy, Star, PackageCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  rank: number;
  _id: string;
  name: string;
  avatar?: { url: string };
  department?: string;
  role: string;
  reputationPoints: number;
  itemsReturned: number;
  averageRating: number | null;
  ratingCount: number;
}

const MEDAL_COLORS = ["text-lamplight", "text-mist", "text-lost"];

export default function Leaderboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => (await api.get("/users/leaderboard")).data.leaderboard as LeaderboardEntry[],
  });

  return (
    <div className="container py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-lamplight/15 text-lamplight">
          <Trophy className="h-6 w-6" />
        </div>
        <h1 className="font-display text-3xl font-bold">Campus Leaderboard</h1>
        <p className="mt-2 text-muted-foreground">
          Recognizing the students and faculty who help reunite the most lost items with their owners.
        </p>
      </motion.div>

      <div className="mx-auto mt-10 max-w-2xl space-y-3">
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}

        {data?.map((entry, i) => (
          <motion.div key={entry._id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
            <Card className={cn("glass", entry.rank <= 3 && "border-lamplight/40")}>
              <CardContent className="flex items-center gap-4 p-4">
                <span
                  className={cn(
                    "w-8 shrink-0 text-center font-display text-lg font-bold",
                    entry.rank <= 3 ? MEDAL_COLORS[entry.rank - 1] : "text-mist"
                  )}
                >
                  #{entry.rank}
                </span>
                <Avatar>
                  <AvatarImage src={entry.avatar?.url} />
                  <AvatarFallback>{entry.name[0]}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{entry.name}</p>
                  <p className="truncate text-xs text-muted-foreground capitalize">{entry.department || entry.role}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <PackageCheck className="h-3.5 w-3.5" /> {entry.itemsReturned}
                  </span>
                  {entry.averageRating && (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Star className="h-3.5 w-3.5 fill-lamplight text-lamplight" /> {entry.averageRating}
                    </span>
                  )}
                  <span className="font-display font-semibold text-lamplight">{entry.reputationPoints} pts</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {!isLoading && !data?.length && (
          <p className="py-12 text-center text-muted-foreground">No activity yet — be the first to help someone find their item!</p>
        )}
      </div>
    </div>
  );
}
