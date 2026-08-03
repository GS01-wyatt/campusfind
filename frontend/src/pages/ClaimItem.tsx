import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ShieldCheck, Upload, Star } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { Claim, LostItemT, FoundItemT } from "@/types";

const FALLBACK_QUESTIONS = [
  "Describe a unique identifying mark or feature on this item.",
  "When and where did you lose/last have this item?",
];

export default function ClaimItem() {
  const { type, itemId, id } = useParams<{ type?: string; itemId?: string; id?: string }>();
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<string[]>([]);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  // Fetch the item being claimed so we can show ITS OWN verification
  // questions (set by the reporter), not a generic hardcoded set.
  const { data: item } = useQuery({
    queryKey: ["item", type, itemId],
    queryFn: async () => (await api.get(`/items/${type}/${itemId}`)).data.item as LostItemT | FoundItemT,
    enabled: !!type && !!itemId,
  });

  const questions = item?.verificationQuestions?.length ? item.verificationQuestions : FALLBACK_QUESTIONS;

  useEffect(() => {
    setAnswers(new Array(questions.length).fill(""));
  }, [questions.length]);

  // If viewing an existing claim (by claim id)
  const { data: existingClaim, refetch } = useQuery({
    queryKey: ["claim", id],
    queryFn: async () => (await api.get(`/claims/${id}`)).data.claim as Claim,
    enabled: !!id,
  });

  const submitClaim = async () => {
    if (answers.some((a) => !a.trim())) return toast.error("Please answer all verification questions.");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append(
        "verificationAnswers",
        JSON.stringify(questions.map((q, i) => ({ question: q, answer: answers[i] })))
      );
      if (idFile) formData.append("studentIdImage", idFile);

      await api.post(`/claims/${type}/${itemId}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Claim submitted! An admin will review it shortly.");
      navigate("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitRating = async () => {
    if (!id || !rating) return toast.error("Please select a star rating.");
    try {
      await api.put(`/claims/${id}/rate`, { score: rating, comment });
      toast.success("Thanks for rating this exchange!");
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // View existing claim mode
  if (id) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <h1 className="font-display text-2xl font-bold">Claim details</h1>
        {existingClaim ? (
          <Card className="glass">
            <CardHeader>
              <CardTitle>{existingClaim.item?.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">
                Status: <span className="rounded-full bg-secondary px-2 py-0.5 text-xs capitalize">{existingClaim.status.replace("_", " ")}</span>
              </p>
              {existingClaim.adminNote && <p className="text-sm text-muted-foreground">Admin note: {existingClaim.adminNote}</p>}

              {existingClaim.status === "returned" && !existingClaim.rating && (
                <div className="space-y-3 border-t border-border pt-4">
                  <Label>Rate the finder</Label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button key={s} onClick={() => setRating(s)}>
                        <Star className={`h-6 w-6 ${s <= rating ? "fill-lamplight text-lamplight" : "text-mist"}`} />
                      </button>
                    ))}
                  </div>
                  <Textarea placeholder="Optional comment" value={comment} onChange={(e) => setComment(e.target.value)} />
                  <Button onClick={submitRating}>Submit rating</Button>
                </div>
              )}
              {existingClaim.rating && (
                <p className="text-sm text-found">You rated this exchange {existingClaim.rating.score}/5 ⭐</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground">Loading claim...</p>
        )}
      </div>
    );
  }

  // New claim submission mode
  return (
    <div className="mx-auto max-w-xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold">Claim this item</h1>
        <p className="mt-1 text-muted-foreground">Answer a few verification questions so admins can confirm ownership.</p>
      </motion.div>

      <Card className="glass mt-6">
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-lamplight" /> Verification</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          {questions.map((q, i) => (
            <div key={i} className="space-y-1.5">
              <Label>{q}</Label>
              <Textarea
                rows={2}
                value={answers[i]}
                onChange={(e) => setAnswers((a) => a.map((v, idx) => (idx === i ? e.target.value : v)))}
              />
            </div>
          ))}

          <div className="space-y-1.5">
            <Label>Upload student/staff ID (for admin verification)</Label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-6 text-sm text-muted-foreground hover:bg-secondary">
              <Upload className="h-4 w-4" />
              {idFile ? idFile.name : "Upload photo of ID"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setIdFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <Button className="w-full" onClick={submitClaim} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit claim for review"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
