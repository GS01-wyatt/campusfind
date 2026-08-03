import { useEffect, useRef, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Suggestion {
  type: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: (v: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({ value, onChange, onSubmit, placeholder = "Search by title, brand, color...", className }: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value.trim()) {
      setSuggestions([]);
      return;
    }
    const timeout = setTimeout(async () => {
      try {
        const { data } = await api.get("/items/suggestions", { params: { q: value } });
        setSuggestions(data.suggestions);
        setOpen(true);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => clearTimeout(timeout);
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      <div className="flex items-center gap-2 rounded-xl border border-input bg-background px-4 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-ring">
        <Search className="h-4 w-4 text-mist" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit?.(value)}
          onFocus={() => suggestions.length && setOpen(true)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          <div className="flex items-center gap-1 border-b border-border px-3 py-2 text-xs text-mist">
            <Sparkles className="h-3 w-3" /> Suggestions
          </div>
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                onChange(s.label);
                onSubmit?.(s.label);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-secondary"
            >
              <span>{s.label}</span>
              <span className="text-xs capitalize text-mist">{s.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
