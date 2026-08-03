import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export default function Contact() {
  const [sending, setSending] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      toast.success("Message sent! Our team will get back to you shortly.");
      (e.target as HTMLFormElement).reset();
    }, 900);
  };

  return (
    <div className="container py-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg text-center">
        <h1 className="font-display text-4xl font-bold">Get in touch</h1>
        <p className="mt-3 text-muted-foreground">Questions, feedback, or partnership ideas — we'd love to hear from you.</p>
      </motion.div>

      <div className="mx-auto mt-12 grid max-w-4xl gap-8 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          {[
            { icon: Mail, label: "support@campusfind.app" },
            { icon: Phone, label: "+1 (555) 010-2024" },
            { icon: MapPin, label: "Campus Security Office, Admin Block" },
          ].map((c) => (
            <Card key={c.label} className="glass flex items-center gap-3 p-4">
              <c.icon className="h-4 w-4 text-lamplight" />
              <span className="text-sm">{c.label}</span>
            </Card>
          ))}
        </div>

        <Card className="glass p-6 md:col-span-3">
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" required placeholder="Your name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required placeholder="you@campus.edu" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" required rows={5} placeholder="How can we help?" />
            </div>
            <Button type="submit" disabled={sending} className="w-full sm:w-auto">
              <Send className="h-4 w-4" /> {sending ? "Sending..." : "Send message"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
