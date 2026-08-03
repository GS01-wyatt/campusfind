const KEY = "cf_recent_searches";
const MAX = 8;

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string) {
  const trimmed = term.trim();
  if (!trimmed) return;
  const existing = getRecentSearches().filter((t) => t.toLowerCase() !== trimmed.toLowerCase());
  const updated = [trimmed, ...existing].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(updated));
}

export function clearRecentSearches() {
  localStorage.removeItem(KEY);
}
