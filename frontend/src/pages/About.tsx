import { motion } from "framer-motion";
import { Users, ShieldCheck, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";

const values = [
  { icon: Users, title: "Community-first", desc: "Built by students, for students — every feature solves a real campus problem." },
  { icon: ShieldCheck, title: "Trust & safety", desc: "Verification workflows keep claims honest and belongings safe." },
  { icon: Sparkles, title: "Smart by default", desc: "Matching and suggestions do the searching so you don't have to." },
];

export default function About() {
  return (
    <div className="container py-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl font-bold">About CampusFind</h1>
        <p className="mt-4 text-muted-foreground">
          CampusFind started as a simple idea: campuses lose thousands of items every semester, and most never make it back
          to their owners. We built a dedicated portal where reporting, searching, and claiming items is fast, secure, and
          genuinely helpful — not just a lost-and-found box gathering dust in a security office.
        </p>
      </motion.div>

      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {values.map((v, i) => (
          <motion.div key={v.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
            <Card className="glass h-full p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-lamplight/15 text-lamplight">
                <v.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display font-semibold">{v.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{v.desc}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
