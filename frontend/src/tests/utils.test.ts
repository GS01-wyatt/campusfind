import { describe, it, expect } from "vitest";
import { cn, formatDate, timeAgo, CATEGORIES, BUILDINGS } from "@/lib/utils";

describe("cn (className merge utility)", () => {
  it("merges class names and dedupes conflicting Tailwind utilities", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });

  it("drops falsy values", () => {
    expect(cn("p-2", false, undefined, null, "text-sm")).toBe("p-2 text-sm");
  });
});

describe("formatDate", () => {
  it("formats an ISO date string as a readable date", () => {
    const result = formatDate("2026-01-15T00:00:00.000Z");
    expect(result).toContain("2026");
    expect(result).toMatch(/Jan/);
  });
});

describe("timeAgo", () => {
  it("returns 'just now' for the current instant", () => {
    expect(timeAgo(new Date())).toMatch(/0s ago|just now/);
  });

  it("returns a minutes-ago string for a time 5 minutes in the past", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    expect(timeAgo(fiveMinAgo)).toBe("5m ago");
  });

  it("returns a days-ago string for a time 3 days in the past", () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    expect(timeAgo(threeDaysAgo)).toBe("3d ago");
  });
});

describe("static reference data", () => {
  it("exposes all 15 required item categories", () => {
    expect(CATEGORIES).toHaveLength(15);
    expect(CATEGORIES).toContain("Phone");
    expect(CATEGORIES).toContain("ID Card");
  });

  it("exposes the campus building list used in filters", () => {
    expect(BUILDINGS.length).toBeGreaterThan(0);
    expect(BUILDINGS).toContain("Library");
  });
});
