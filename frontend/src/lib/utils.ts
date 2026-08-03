import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function timeAgo(date: string | Date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  const units: [number, string][] = [
    [60, "s"],
    [60, "m"],
    [24, "h"],
    [7, "d"],
    [4.345, "w"],
    [12, "mo"],
    [Number.POSITIVE_INFINITY, "y"],
  ];
  let value = seconds;
  for (const [amount, unit] of units) {
    if (value < amount) return `${Math.floor(value)}${unit} ago`;
    value /= amount;
  }
  return "just now";
}

export const CATEGORIES = [
  "Phone", "Laptop", "Tablet", "Bag", "Wallet", "Keys", "ID Card",
  "Water Bottle", "Charger", "Earbuds", "Books", "Watch", "Helmet",
  "Clothing", "Others",
] as const;

export const BUILDINGS = [
  "Library", "Engineering Block", "Main Cafeteria", "Sports Complex",
  "Hostel A", "Hostel B", "Admin Block", "Auditorium",
] as const;
