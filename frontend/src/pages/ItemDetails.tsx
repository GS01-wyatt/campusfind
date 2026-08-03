import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { MapPin, Calendar, Share2, MessageSquare, ShieldCheck, ZoomIn, DollarSign, Download, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { formatDate, timeAgo } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { ItemReportPdf } from "@/components/shared/ItemReportPdf";
import type { LostItemT, FoundItemT } from "@/types";
import toast from "react-hot-toast";

export default function ItemDetails() {
  const { type, id } = useParams<{ type: "lost" | "found"; id: string }>();
  const itemType = type === "found" ? "found" : "lost";
  const { user } = useAuth();
  const [activeImg, setActiveImg] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["item", itemType, id],
    queryFn: async () => (await api.get(`/items/${itemType}/${id}`)).data.item as LostItemT | FoundItemT,
  });

  const { data: matches } = useQuery({
    queryKey: ["item-matches", itemType, id],
    queryFn: async () => (await api.get(`/items/${itemType}/${id}/matches`)).data.matches,
    enabled: !!id,
  });

  if (isLoading || !data) {
    return <div className="container py-16 text-center text-muted-foreground">Loading item details...</div>;
  }

  const location = itemType === "lost" ? (data as LostItemT).lastSeenLocation : (data as FoundItemT).foundLocation;
  const date = itemType === "lost" ? (data as LostItemT).dateLost : (data as FoundItemT).dateFound;
  const reward = itemType === "lost" ? (data as LostItemT).reward : undefined;
  const reporter = typeof data.reportedBy === "object" ? data.reportedBy : null;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: data.title, url });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard.");
    }
  };

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const downloadReport = async () => {
    setDownloadingPdf(true);
    try {
      const { pdf } = await import("@react-pdf/renderer");
      const blob = await pdf(<ItemReportPdf item={data} type={itemType} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `campusfind-${itemType}-${data._id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Couldn't generate the PDF report. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="container py-10">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Dialog>
              <DialogTrigger asChild>
                <button className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-border bg-secondary">
                  {data.images?.[activeImg]?.url ? (
                    <img src={data.images[activeImg].url} alt={data.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-mist">No photo available</div>
                  )}
                  <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-1 text-xs opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                    <ZoomIn className="h-3 w-3" /> Zoom
                  </span>
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <img src={data.images?.[activeImg]?.url} alt={data.title} className="w-full rounded-lg" />
              </DialogContent>
            </Dialog>

            {data.images?.length > 1 && (
              <div className="mt-3 flex gap-2">
                {data.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${i === activeImg ? "border-lamplight" : "border-transparent"}`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-start justify-between gap-4">
              <div>
                <Badge variant={itemType === "lost" ? "lost" : "found"} className="mb-2 capitalize">{itemType}</Badge>
                <h1 className="font-display text-3xl font-bold">{data.title}</h1>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={downloadReport} disabled={downloadingPdf} aria-label="Download PDF report">
                  {downloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                </Button>
                <Button variant="outline" size="icon" onClick={handleShare} aria-label="Share item">
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <p className="mt-4 leading-relaxed text-muted-foreground">{data.description}</p>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Info label="Category" value={data.category} />
              <Info label="Brand" value={data.brand || "—"} />
              <Info label="Color" value={data.color || "—"} />
              <Info label="Location" value={location} icon={MapPin} />
              <Info label="Date" value={formatDate(date)} icon={Calendar} />
              {reward ? <Info label="Reward" value={`₹${reward}`} icon={DollarSign} /> : null}
            </div>
          </motion.div>
        </div>

        <div className="space-y-6">
          <Card className="glass p-5">
            <h3 className="font-display font-semibold">Reported by</h3>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lamplight/20 font-medium text-lamplight">
                {reporter?.name?.[0] || "?"}
              </div>
              <div>
                <p className="text-sm font-medium">{reporter?.name || "Community member"}</p>
                <p className="text-xs text-mist">{reporter?.reputationPoints ?? 0} reputation points</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {user ? (
                <>
                  <Button className="w-full" asChild>
                    <Link to={`/claim/${itemType}/${data._id}`}>
                      <ShieldCheck className="h-4 w-4" /> Claim this item
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full" asChild>
                    <Link to="/chat"><MessageSquare className="h-4 w-4" /> Message reporter</Link>
                  </Button>
                </>
              ) : (
                <Button className="w-full" asChild>
                  <Link to="/login">Log in to claim or message</Link>
                </Button>
              )}
            </div>
          </Card>

          {data.qrCode && (
            <Card className="glass p-5 text-center">
              <h3 className="font-display font-semibold">Scan to view</h3>
              <img src={data.qrCode} alt="QR code" className="mx-auto mt-3 h-32 w-32" />
              <p className="mt-2 text-xs text-mist">Anyone can scan this to jump straight to this listing.</p>
            </Card>
          )}

          {matches && matches.length > 0 && (
            <Card className="glass p-5">
              <h3 className="font-display font-semibold">Possible matches</h3>
              <div className="mt-3 space-y-2">
                {matches.slice(0, 3).map((m: any) => (
                  <Link
                    key={m.item._id}
                    to={`/items/${itemType === "lost" ? "found" : "lost"}/${m.item._id}`}
                    className="flex items-center justify-between rounded-lg border border-border p-2.5 text-sm hover:bg-secondary"
                  >
                    <span className="line-clamp-1">{m.item.title}</span>
                    <span className="font-mono text-xs text-lamplight">{m.score}%</span>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          <p className="px-1 text-xs text-mist">Reported {timeAgo(data.createdAt)} · {data.views} views</p>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="flex items-center gap-1 text-xs text-mist">{Icon && <Icon className="h-3 w-3" />} {label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}
