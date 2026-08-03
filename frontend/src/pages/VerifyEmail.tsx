import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2, Compass } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export default function VerifyEmail() {
  const { token } = useParams<{ token: string }>();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    api
      .get(`/auth/verify-email/${token}`)
      .then(() => {
        setStatus("success");
        refreshUser();
      })
      .catch((err) => {
        setStatus("error");
        setMessage(getErrorMessage(err));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm text-center">
        <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-lamplight text-ink">
          <Compass className="h-5 w-5" />
        </span>
        <Card className="glass p-8">
          {status === "loading" && (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-lamplight" />
              <p className="text-sm text-muted-foreground">Verifying your email...</p>
            </div>
          )}
          {status === "success" && (
            <div className="flex flex-col items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-found" />
              <h1 className="font-display text-lg font-semibold">Email verified!</h1>
              <p className="text-sm text-muted-foreground">You're all set. Claim submissions and email alerts are now unlocked.</p>
              <Button asChild className="mt-2 w-full">
                <Link to="/dashboard">Go to dashboard</Link>
              </Button>
            </div>
          )}
          {status === "error" && (
            <div className="flex flex-col items-center gap-3">
              <XCircle className="h-8 w-8 text-destructive" />
              <h1 className="font-display text-lg font-semibold">Verification failed</h1>
              <p className="text-sm text-muted-foreground">{message}</p>
              <Button asChild variant="outline" className="mt-2 w-full">
                <Link to="/settings">Resend from Settings</Link>
              </Button>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
