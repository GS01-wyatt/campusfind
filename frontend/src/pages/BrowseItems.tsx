import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Inbox } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "@/lib/api";
import { SearchBar } from "@/components/shared/SearchBar";
import { ItemCard } from "@/components/shared/ItemCard";
import { CardSkeleton } from "@/components/shared/CardSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { CATEGORIES, BUILDINGS } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { addRecentSearch } from "@/lib/recentSearches";
import type { PaginatedItems, LostItemT, FoundItemT } from "@/types";

type SortOption = "newest" | "oldest" | "most_viewed";

export default function BrowseItems() {
  const { type } = useParams<{ type: "lost" | "found" }>();
  const itemType = type === "found" ? "found" : "lost";
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [building, setBuilding] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortOption>("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const sentinelRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["items", itemType, q, category, building, status, sort, dateFrom, dateTo],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await api.get<PaginatedItems<LostItemT | FoundItemT>>(`/items/${itemType}`, {
        params: { page: pageParam, q, category, building, status, sort, dateFrom, dateTo, limit: 9 },
      });
      return data;
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
  });

  const items = (data?.pages.flatMap((p) => p.items) ?? []) as (LostItemT | FoundItemT)[];

  // --- True infinite scroll: auto-fetch the next page when the sentinel div
  // scrolls into view, instead of requiring a manual click. ---
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const runSearch = (value: string) => {
    if (value.trim()) addRecentSearch(value.trim());
  };

  const toggleBookmark = async (id: string) => {
    if (!user) return toast.error("Log in to bookmark items.");
    await api.post(`/items/${itemType}/${id}/bookmark`);
    queryClient.invalidateQueries({ queryKey: ["items", itemType] });
  };

  return (
    <div className="container py-10">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold capitalize">{itemType} items</h1>
        <p className="mt-1 text-muted-foreground">
          {itemType === "lost" ? "Browse items reported lost across campus." : "Browse items currently held pending a claim."}
        </p>
      </motion.div>

      <div className="mt-6 flex flex-col gap-3">
        <SearchBar value={q} onChange={setQ} onSubmit={runSearch} className="md:max-w-md" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={building} onValueChange={setBuilding}>
            <SelectTrigger><SelectValue placeholder="Building" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All buildings</SelectItem>
              {BUILDINGS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="matched">Matched</SelectItem>
              <SelectItem value="claimed">Claimed</SelectItem>
              <SelectItem value="returned">Returned</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
            <SelectTrigger><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="most_viewed">Most viewed</SelectItem>
            </SelectContent>
          </Select>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="From date" />
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="To date" />
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
          : items.map((item) => (
              <ItemCard
                key={item._id}
                item={item}
                type={itemType}
                onBookmark={() => toggleBookmark(item._id)}
                bookmarked={item.isBookmarked}
              />
            ))}
      </div>

      {!isLoading && items.length === 0 && (
        <EmptyState
          icon={Inbox}
          title={`No ${itemType} items found`}
          description="Try adjusting your filters, or check back later as new reports come in."
        />
      )}

      {/* Auto-loading sentinel + a manual fallback for keyboard/reduced-motion users */}
      <div ref={sentinelRef} className="mt-10 flex justify-center">
        {isFetchingNextPage && <CardSkeleton />}
        {!isFetchingNextPage && hasNextPage && (
          <button
            onClick={() => fetchNextPage()}
            className="text-sm font-medium text-lamplight underline-offset-4 hover:underline"
          >
            Load more
          </button>
        )}
      </div>
    </div>
  );
}
