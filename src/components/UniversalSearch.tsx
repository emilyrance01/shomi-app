import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Calendar, User, Building2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";

interface SearchResult {
  id: string;
  type: "event" | "person" | "venue";
  title: string;
  subtitle?: string;
  image?: string;
  url: string;
}

interface UniversalSearchProps {
  onEventSearch?: (query: string) => void;
}

export function UniversalSearch({ onEventSearch }: UniversalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    // Also update the parent event filter
    onEventSearch?.(query);

    if (query.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchAll(query.trim()), 300);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const searchAll = async (q: string) => {
    setLoading(true);
    const lowerQ = `%${q}%`;

    const [profilesRes, eventsRes, hostedEventsRes, venuesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, location")
        .or(`display_name.ilike.${lowerQ},email.ilike.${lowerQ},location.ilike.${lowerQ}`)
        .limit(5),
      supabase
        .from("user_created_events")
        .select("event_id, title, location, image_url, start_date, category")
        .or(`title.ilike.${lowerQ},location.ilike.${lowerQ},description.ilike.${lowerQ},category.ilike.${lowerQ}`)
        .limit(5),
      supabase
        .from("hosted_events")
        .select("event_id, title, location, image_url, start_date, category")
        .eq("status", "published")
        .eq("approval_status", "approved")
        .or(`title.ilike.${lowerQ},location.ilike.${lowerQ},description.ilike.${lowerQ},category.ilike.${lowerQ}`)
        .limit(5),
      supabase
        .from("venues")
        .select("id, name, address, city, image_urls, venue_type")
        .or(`name.ilike.${lowerQ},address.ilike.${lowerQ},city.ilike.${lowerQ},venue_type.ilike.${lowerQ}`)
        .limit(5),
    ]);

    const mapped: SearchResult[] = [];

    // People
    (profilesRes.data || []).forEach((p) =>
      mapped.push({
        id: p.user_id,
        type: "person",
        title: p.display_name || "User",
        subtitle: p.location || undefined,
        image: p.avatar_url || undefined,
        url: `/user/${p.user_id}`,
      })
    );

    // Events (deduplicate by event_id)
    const seenEvents = new Set<string>();
    [...(eventsRes.data || []), ...(hostedEventsRes.data || [])].forEach((e) => {
      if (seenEvents.has(e.event_id)) return;
      seenEvents.add(e.event_id);
      mapped.push({
        id: e.event_id,
        type: "event",
        title: e.title,
        subtitle: e.location || e.category || undefined,
        image: e.image_url || undefined,
        url: `/event/${e.event_id}`,
      });
    });

    // Venues
    (venuesRes.data || []).forEach((v) =>
      mapped.push({
        id: v.id,
        type: "venue",
        title: v.name,
        subtitle: [v.address, v.city].filter(Boolean).join(", ") || v.venue_type || undefined,
        image: v.image_urls?.[0] || undefined,
        url: `/venue/${v.id}`,
      })
    );

    setResults(mapped);
    setIsOpen(mapped.length > 0);
    setLoading(false);
  };

  const handleSelect = (result: SearchResult) => {
    setIsOpen(false);
    setQuery("");
    navigate(result.url);
  };

  const iconForType = (type: SearchResult["type"]) => {
    switch (type) {
      case "person": return <User className="h-4 w-4 text-primary" />;
      case "event": return <Calendar className="h-4 w-4 text-accent" />;
      case "venue": return <Building2 className="h-4 w-4 text-secondary" />;
    }
  };

  const labelForType = (type: SearchResult["type"]) => {
    switch (type) {
      case "person": return "People";
      case "event": return "Events";
      case "venue": return "Venues";
    }
  };

  // Group results by type
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.type] = acc[r.type] || []).push(r);
    return acc;
  }, {});

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex items-center gap-2.5 rounded-full bg-background/85 backdrop-blur border shadow-xl px-3 py-1">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setIsOpen(true)}
            placeholder="Search events, people, venues…"
            aria-label="Search everything"
            className="h-10 text-sm pl-9 pr-8 rounded-full bg-transparent border-0 shadow-none focus-visible:ring-0"
          />
          {query && (
            <button
              onClick={() => { setQuery(""); setResults([]); setIsOpen(false); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-card border rounded-xl shadow-2xl overflow-hidden z-50 max-h-[60vh] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          {loading && (
            <div className="px-4 py-3 text-sm text-muted-foreground text-center">Searching…</div>
          )}

          {(["person", "event", "venue"] as const).map((type) => {
            const items = grouped[type];
            if (!items?.length) return null;
            return (
              <div key={type}>
                <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30 flex items-center gap-1.5">
                  {iconForType(type)}
                  {labelForType(type)}
                </div>
                {items.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleSelect(r)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent/10 transition-colors text-left"
                  >
                    {r.type === "person" ? (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={r.image} />
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {(r.title || "U")[0].toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ) : r.image ? (
                      <img src={r.image} alt="" className="h-8 w-8 rounded-md object-cover" />
                    ) : (
                      <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center">
                        {iconForType(r.type)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-foreground">{r.title}</p>
                      {r.subtitle && (
                        <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {r.subtitle}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            );
          })}

          {!loading && results.length === 0 && (
            <div className="px-4 py-6 text-sm text-muted-foreground text-center">No results found</div>
          )}
        </div>
      )}
    </div>
  );
}
