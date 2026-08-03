export type Role = "student" | "faculty" | "admin";
export type ItemStatus = "open" | "matched" | "claimed" | "returned" | "closed";
export type ItemType = "lost" | "found";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  studentId?: string;
  phone?: string;
  department?: string;
  avatar?: { url: string; publicId: string };
  isBanned?: boolean;
  emailVerified?: boolean;
  reputationPoints: number;
  itemsReturned: number;
  bookmarks: string[];
  theme?: "light" | "dark" | "system";
  notificationPrefs?: { email: boolean; realtime: boolean; matchAlerts: boolean };
  createdAt?: string;
}

export interface ItemImage {
  url: string;
  publicId: string;
}

export interface BaseItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  brand?: string;
  color?: string;
  building?: string;
  images: ItemImage[];
  contactNumber: string;
  contactEmail: string;
  status: ItemStatus;
  reportedBy: { _id: string; name: string; avatar?: { url: string }; reputationPoints?: number } | string;
  qrCode?: string;
  verificationQuestions?: string[];
  views: number;
  isBookmarked?: boolean;
  createdAt: string;
}

export interface LostItemT extends BaseItem {
  dateLost: string;
  lastSeenLocation: string;
  reward?: number;
}

export interface FoundItemT extends BaseItem {
  dateFound: string;
  foundLocation: string;
  currentHolding?: string;
}

export interface Claim {
  _id: string;
  item: LostItemT | FoundItemT;
  itemModel: "LostItem" | "FoundItem";
  claimant: { _id: string; name: string; email: string; avatar?: { url: string } } | string;
  verificationAnswers: { question: string; answer: string }[];
  studentIdImage?: ItemImage;
  status: "pending" | "under_review" | "approved" | "rejected" | "returned";
  adminNote?: string;
  rating?: { score: number; comment: string };
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: "claim_update" | "new_match" | "message" | "announcement" | "system";
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ChatT {
  _id: string;
  participants: { _id: string; name: string; avatar?: { url: string } }[];
  item?: LostItemT | FoundItemT;
  lastMessage: string;
  lastMessageAt: string;
  otherParticipantOnline?: boolean;
}

export interface Message {
  _id: string;
  chat: string;
  sender: { _id: string; name: string; avatar?: { url: string } };
  text: string;
  image?: { url: string; publicId: string };
  status: "sent" | "delivered" | "read";
  read: boolean;
  createdAt: string;
}

export interface PaginatedItems<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
}

export interface AdminStats {
  totalLost: number;
  totalFound: number;
  totalReturned: number;
  pendingClaims: number;
  totalUsers: number;
  successRate: number;
  monthlyGraph: { month: string; lost: number; found: number }[];
  campusHeatmap: { building: string; count: number }[];
  recentActivity: { type: string; text: string; at: string }[];
}
