import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Search, ShieldCheck, QrCode, MessageSquare, Sparkles, MapPin,
  Smartphone, Laptop, Watch, Key, ArrowRight, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const floatIcons = [
  { Icon: Smartphone, top: "12%", left: "8%", delay: 0 },
  { Icon: Laptop, top: "68%", left: "6%", delay: 0.6 },
  { Icon: Watch, top: "20%", left: "88%", delay: 0.3 },
  { Icon: Key, top: "70%", left: "90%", delay: 0.9 },
];

const steps = [
  { n: "Report", d: "Log a lost or found item in under a minute with photos and details." },
  { n: "Match", d: "Our matching engine compares text & category across the campus feed." },
  { n: "Verify", d: "Claimants answer verification questions and upload student ID." },
  { n: "Reunite", d: "Admins approve the claim and the item is marked returned." },
];

const features = [
  { icon: Search, title: "Instant search", desc: "Category, building, and date filters with AI keyword suggestions." },
  { icon: ShieldCheck, title: "Verified claims", desc: "A structured claim workflow keeps items safe from false claimants." },
  { icon: QrCode, title: "QR-tagged items", desc: "Every report gets a scannable QR code for quick lookup on the go." },
  { icon: MessageSquare, title: "In-app chat", desc: "Message the finder or owner directly, without sharing personal contacts." },
  { icon: MapPin, title: "Campus heatmap", desc: "See which buildings report the most lost items at a glance." },
  { icon: Sparkles, title: "Smart matching", desc: "New reports are auto-compared against the opposite feed for likely matches." },
];

export default function Landing() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-lamplight/5 to-transparent">
        {floatIcons.map(({ Icon, top, left, delay }, i) => (
          <motion.div
            key={i}
            className="absolute hidden text-lamplight/25 md:block"
            style={{ top, left }}
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 4, repeat: Infinity, delay, ease: "easeInOut" }}
          >
            <Icon className="h-10 w-10" />
          </motion.div>
        ))}

        <div className="container relative flex flex-col items-center py-24 text-center md:py-32">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-found animate-pulse" /> Live across your campus, right now
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight md:text-6xl"
          >
            Lost something on campus? <span className="text-lamplight">It finds its way back.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-5 max-w-xl text-base text-muted-foreground md:text-lg"
          >
            CampusFind connects students and faculty the moment something is lost or found —
            with smart matching, verified claims, and real-time notifications.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Button size="lg" asChild>
              <Link to="/report/lost">Report a lost item <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/browse/found">Browse found items</Link>
            </Button>
          </motion.div>

          {/* Signature element: a floating "ID lanyard tag" showcasing a live-feeling item report */}
          <motion.div
            initial={{ opacity: 0, y: 40, rotate: -3 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            transition={{ duration: 0.7, delay: 0.45 }}
            className="tag-card glass mt-16 w-full max-w-sm text-left shadow-glow"
          >
            <div className="flex items-start justify-between p-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-mist">Found · Engineering Block</p>
                <h3 className="mt-1 font-display text-lg font-semibold">Black Backpack</h3>
                <p className="mt-1 text-sm text-muted-foreground">Wildcraft, contains a laptop sleeve. Held at security office.</p>
              </div>
              <span className="rounded-full bg-found/15 px-2.5 py-1 text-xs font-medium text-found">Found</span>
            </div>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-mist">
              <span>Scanned via QR · 2m ago</span>
              <CheckCircle2 className="h-4 w-4 text-found" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container py-20">
        <h2 className="text-center font-display text-3xl font-bold">From lost to returned, in four steps</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="relative rounded-2xl border border-border p-6"
            >
              <span className="font-mono text-xs text-lamplight">Step {i + 1}</span>
              <h3 className="mt-2 font-display text-lg font-semibold">{s.n}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="border-t border-border/60 bg-secondary/20 py-20">
        <div className="container">
          <h2 className="text-center font-display text-3xl font-bold">Built like a real campus service</h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-muted-foreground">
            Not just a form — a full workflow with verification, chat, and analytics for administrators.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.4 }}
              >
                <Card className="glass h-full p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lamplight/15 text-lamplight">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-3xl border border-border bg-gradient-to-br from-lamplight/10 to-transparent p-12"
        >
          <h2 className="font-display text-3xl font-bold">Ready to help your campus find its way back?</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">Join CampusFind and turn every lost item into a returned one.</p>
          <Button size="lg" className="mt-6" asChild>
            <Link to="/register">Create your free account</Link>
          </Button>
        </motion.div>
      </section>
    </div>
  );
}
