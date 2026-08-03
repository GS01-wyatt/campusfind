import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Moon, Sun, KeyRound, MailWarning, MailCheck, LogOut } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Settings() {
  const { user, setUser, resendVerificationEmail, logoutAllDevices } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [prefs, setPrefs] = useState(user?.notificationPrefs || { email: true, realtime: true, matchAlerts: true });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);

  const savePrefs = async (updated: typeof prefs) => {
    setPrefs(updated);
    const { data } = await api.put("/auth/profile", { notificationPrefs: updated });
    setUser(data.user);
  };

  const changePassword = async () => {
    setSaving(true);
    try {
      await api.put("/auth/password", passwords);
      toast.success("Password updated.");
      setPasswords({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your appearance, notifications, and security.</p>
      </motion.div>

      <Card className="glass">
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            Dark mode
          </div>
          <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} />
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {[
            { key: "realtime", label: "Real-time in-app notifications" },
            { key: "email", label: "Email alerts" },
            { key: "matchAlerts", label: "New matching item alerts" },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between">
              <Label className="font-normal">{row.label}</Label>
              <Switch
                checked={(prefs as any)[row.key]}
                onCheckedChange={(v) => savePrefs({ ...prefs, [row.key]: v })}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div className="flex items-center gap-2 text-sm">
              {user?.emailVerified ? (
                <>
                  <MailCheck className="h-4 w-4 text-found" /> Email verified
                </>
              ) : (
                <>
                  <MailWarning className="h-4 w-4 text-lost" /> Email not verified
                </>
              )}
            </div>
            {!user?.emailVerified && (
              <Button variant="outline" size="sm" onClick={resendVerificationEmail}>
                Resend link
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div className="flex items-center gap-2 text-sm">
              <LogOut className="h-4 w-4" /> Log out of every device
            </div>
            <Button variant="outline" size="sm" onClick={logoutAllDevices}>
              Log out everywhere
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4" /> Change password</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Current password</Label>
            <Input type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>New password</Label>
            <Input type="password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          </div>
          <Button onClick={changePassword} disabled={saving}>{saving ? "Updating..." : "Update password"}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
