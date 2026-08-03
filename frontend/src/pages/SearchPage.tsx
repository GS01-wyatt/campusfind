import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { SearchX } from "lucide-react";
import { api } from "@/lib/api";
import { SearchBar } from "@/components/shared/SearchBar";
import { ItemCard } from "@/components/shared/ItemCard";
import { CardSkeleton } from "@/components/shared/CardSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/useDebounce";

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<string[]>(() => JSON.parse(localStorage.getItem("cf_recent_searches") || "[]"));
  const debouncedQ = useDebounce(q, 350);

  const saveSearch = (term: string) => {
    if (!term.trim()) return;
    const updated = [term, ...recent.filter((r) => r !== term)].slice(0, 8);
    setRecent(updated);
    localStorage.setItem("cf_recent_searches", JSON.stringify(updated));
  };

  const lostQuery = useQuery({
    queryKey: ["search-lost", debouncedQ],
    queryFn: async () => (await api.get("/items/lost", { params: { q: debouncedQ, limit: 12 } })).data.items,
    enabled: !!debouncedQ,
  });
  const foundQuery = useQuery({
    queryKey: ["search-found", debouncedQ],
    queryFn: async () => (await api.get("/items/found", { params: { q: debouncedQ, limit: 12 } })).data.items,
    enabled: !!debouncedQ,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Search & filter</h1>
        <p className="text-muted-foreground">Search across every lost and found report on campus.</p>
      </div>

      <SearchBar value={q} onChange={setQ} onSubmit={saveSearch} className="max-w-xl" placeholder="Try 'blue backpack' or 'iPhone'" />

      {!debouncedQ && recent.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-mist">Recent searches</p>
          <div className="flex flex-wrap gap-2">
            {recent.map((r) => (
              <button
                key={r}
                onClick={() => setQ(r)}
                className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-secondary"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {debouncedQ && (
        <Tabs defaultValue="lost">
          <TabsList>
            <TabsTrigger value="lost">Lost ({lostQuery.data?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="found">Found ({foundQuery.data?.length ?? 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="lost">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {lostQuery.isLoading
                ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
                : lostQuery.data?.map((item: any) => <ItemCard key={item._id} item={item} type="lost" />)}
            </motion.div>
            {!lostQuery.isLoading && lostQuery.data?.length === 0 && (
              <EmptyState icon={SearchX} title="No lost items match" description="Try a different keyword or check the found tab." />
            )}
          </TabsContent>

          <TabsContent value="found">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {foundQuery.isLoading
                ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
                : foundQuery.data?.map((item: any) => <ItemCard key={item._id} item={item} type="found" />)}
            </motion.div>
            {!foundQuery.isLoading && foundQuery.data?.length === 0 && (
              <EmptyState icon={SearchX} title="No found items match" description="Try a different keyword or check the lost tab." />
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
