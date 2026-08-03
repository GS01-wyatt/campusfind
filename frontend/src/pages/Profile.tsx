import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Award, Package, Bookmark } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatCard } from "@/components/shared/StatCard";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    department: user?.department || "",
    studentId: user?.studentId || "",
  });
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put("/auth/profile", form);
      setUser(data.user);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={user?.avatar?.url} />
          <AvatarFallback className="text-xl">{user?.name?.[0]}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-display text-2xl font-bold">{user?.name}</h1>
          <p className="text-muted-foreground">{user?.email} · <span className="capitalize">{user?.role}</span></p>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reputation" value={user?.reputationPoints ?? 0} icon={Award} tone="lamplight" />
        <StatCard label="Items returned" value={user?.itemsReturned ?? 0} icon={Package} tone="found" delay={0.05} />
        <StatCard label="Bookmarks" value={user?.bookmarks?.length ?? 0} icon={Bookmark} delay={0.1} />
      </div>

      <Card className="glass">
        <CardHeader><CardTitle>Edit profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Student / Staff ID</Label>
              <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
            </div>
          </div>
          <Button onClick={onSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
