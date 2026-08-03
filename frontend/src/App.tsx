import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Compass } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";

// Route-level code splitting: each page becomes its own chunk, fetched only
// when the user actually navigates there, instead of one large main bundle.
const Landing = lazy(() => import("@/pages/Landing"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const VerifyEmail = lazy(() => import("@/pages/VerifyEmail"));
const About = lazy(() => import("@/pages/About"));
const Contact = lazy(() => import("@/pages/Contact"));
const BrowseItems = lazy(() => import("@/pages/BrowseItems"));
const ItemDetails = lazy(() => import("@/pages/ItemDetails"));
const Leaderboard = lazy(() => import("@/pages/Leaderboard"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ReportLost = lazy(() => import("@/pages/ReportLost"));
const ReportFound = lazy(() => import("@/pages/ReportFound"));
const SearchPage = lazy(() => import("@/pages/SearchPage"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Profile = lazy(() => import("@/pages/Profile"));
const ClaimItem = lazy(() => import("@/pages/ClaimItem"));
const Chat = lazy(() => import("@/pages/Chat"));
const Settings = lazy(() => import("@/pages/Settings"));

const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const Analytics = lazy(() => import("@/pages/Analytics"));

function RouteFallback() {
  return (
    <div className="flex h-[60vh] items-center justify-center">
      <Compass className="h-8 w-8 animate-spin text-lamplight" />
    </div>
  );
}

export default function App() {
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public marketing / browsing */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/browse/:type" element={<BrowseItems />} />
            <Route path="/items/:type/:id" element={<ItemDetails />} />
          </Route>

          {/* Authenticated dashboard app */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/report/lost" element={<ReportLost />} />
              <Route path="/report/found" element={<ReportFound />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/claims/:id" element={<ClaimItem />} />
              <Route path="/claim/:type/:itemId" element={<ClaimItem />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/chat/:id" element={<Chat />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Admin-only */}
          <Route element={<ProtectedRoute adminOnly />}>
            <Route element={<DashboardShell />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/analytics" element={<Analytics />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}
