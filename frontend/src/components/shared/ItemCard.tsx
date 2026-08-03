import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { MapPin, Bookmark, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import type { FoundItemT, LostItemT, ItemType } from "@/types";

interface Props {
  item: LostItemT | FoundItemT;
  type: ItemType;
  onBookmark?: () => void;
  bookmarked?: boolean;
}

export function ItemCard({ item, type, onBookmark, bookmarked }: Props) {
  const isLost = type === "lost";
  const location = isLost ? (item as LostItemT).lastSeenLocation : (item as FoundItemT).foundLocation;
  const date = isLost ? (item as LostItemT).dateLost : (item as FoundItemT).dateFound;
  const reporter = typeof item.reportedBy === "object" ? item.reportedBy.name : "Someone";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35 }}
      whileHover={{ y: -4 }}
    >
      <Card className="tag-card group overflow-hidden glass hover:shadow-glow transition-shadow">
        <Link to={`/items/${type}/${item._id}`} className="block">
          <div className="relative h-40 w-full overflow-hidden bg-secondary">
            {item.images?.[0]?.url ? (
              <img
                src={item.images[0].url}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-mist font-mono text-xs">No photo</div>
            )}
            <Badge variant={isLost ? "lost" : "found"} className="absolute left-3 top-3 capitalize backdrop-blur-sm">
              {type}
            </Badge>
            {onBookmark && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onBookmark();
                }}
                className="absolute right-3 top-3 rounded-full bg-background/80 p-1.5 backdrop-blur-sm hover:bg-background"
                aria-label="Bookmark item"
              >
                <Bookmark className={cn("h-4 w-4", bookmarked && "fill-lamplight text-lamplight")} />
              </button>
            )}
          </div>
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-semibold leading-tight line-clamp-1">{item.title}</h3>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mist">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {location}
              </span>
              <span className="font-mono">{formatDate(date)}</span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">by {reporter}</span>
              <span className="flex items-center gap-1 text-mist">
                <Eye className="h-3 w-3" /> {item.views ?? 0} · {timeAgo(item.createdAt)}
              </span>
            </div>
          </div>
        </Link>
      </Card>
    </motion.div>
  );
}
