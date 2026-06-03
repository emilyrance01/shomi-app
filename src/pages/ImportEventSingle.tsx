import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, useSearchParams } from "react-router-dom";

// Lightweight single-event import with optional auto-prefill from a URL
const defaultUrl = "https://tickets.oztix.com.au/outlet/event/07b13cd1-5851-4c6a-8e38-92931b43ea34?utm_source=IndianOceanHotel&utm_medium=Website";

function isoToLocalParts(iso?: string) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: "", time: "" };
  const date = d.toISOString().slice(0, 10);
  const time = d.toISOString().slice(11, 16);
  return { date, time };
}

export default function ImportEventSingle() {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialUrl = useMemo(() => searchParams.get("url") || defaultUrl, [searchParams]);

  const [url, setUrl] = useState<string>(initialUrl);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(""); // YYYY-MM-DD
  const [time, setTime] = useState(""); // HH:mm
  const [location, setLocation] = useState("Indian Ocean Hotel");
  const [category, setCategory] = useState("music");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [autoPrefetched, setAutoPrefetched] = useState(false);

  useEffect(() => {
    document.title = "Add Event from URL | Shomi";
    const meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      const m = document.createElement("meta");
      m.name = "description";
      m.content = "Quickly add a public event listing from a URL";
      document.head.appendChild(m);
    }
  }, []);

  // Auto prefetch when URL is provided as a query parameter
  useEffect(() => {
    const urlParam = searchParams.get('url');
    if (urlParam && !autoPrefetched) {
      setAutoPrefetched(true);
      fetchAndPrefill();
    }
  }, [searchParams, autoPrefetched]);

  const parseFromHtml = (html: string) => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content");
      const pageTitle = doc.title?.trim();
      const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute("content") ||
        doc.querySelector('meta[property="og:description"]')?.getAttribute("content") || "";
      const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ||
        doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content') ||
        (doc.querySelector('img') as HTMLImageElement | null)?.src || "";
      if (ogImage) setImageUrl(ogImage);

      // Try JSON-LD first (most reliable)
      let startISO: string | undefined;
      let endISO: string | undefined;
      let venueName: string | undefined;
      const ldNodes = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
      for (const node of ldNodes) {
        try {
          const json = JSON.parse(node.textContent || "{}");
          const items = Array.isArray(json) ? json : [json];
          for (const it of items) {
            if (it && (it['@type'] === 'Event' || (Array.isArray(it['@type']) && it['@type'].includes('Event')))) {
              if (it.name && !title) setTitle(String(it.name));
              if (it.description && !description) setDescription(String(it.description));
              if (it.startDate) startISO = String(it.startDate);
              if (it.endDate) endISO = String(it.endDate);
              if (it.location) {
                if (typeof it.location === 'string') venueName = it.location;
                else if (it.location.name) venueName = String(it.location.name);
              }
            }
          }
        } catch (_) { /* ignore JSON parse errors */ }
      }

      // Fallbacks
      if (!title) setTitle(ogTitle || pageTitle || "");
      if (!description && metaDesc) setDescription(metaDesc);
      if (venueName && !location) setLocation(venueName);

      // Extract date/time if no JSON-LD
      if (!startISO) {
        const text = doc.body?.innerText || "";
        const dateRegex = /(Mon|Tue|Wed|Thu|Fri|Sat|Sun)?\s*,?\s*(\d{1,2})\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*(\d{4})?/i;
        const timeRegex = /(\d{1,2}):(\d{2})\s*(am|pm)?/i;
        const dMatch = text.match(dateRegex);
        const tMatch = text.match(timeRegex);
        if (dMatch) {
          const day = dMatch[2];
          const mon = dMatch[3];
          const year = dMatch[4] || new Date().getFullYear();
          const months: Record<string, number> = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
          const month = months[mon.toLowerCase().slice(0,3)];
          const hh = tMatch ? ((): number => {
            let h = parseInt(tMatch[1], 10);
            const mer = (tMatch[3] || '').toLowerCase();
            if (mer === 'pm' && h < 12) h += 12;
            if (mer === 'am' && h === 12) h = 0;
            return h;
          })() : 20; // default 20:00
          const mm = tMatch ? parseInt(tMatch[2], 10) : 0;
          const local = new Date(Number(year), month, Number(day), hh, mm);
          startISO = local.toISOString();
        }
      }

      const { date: dPart, time: tPart } = isoToLocalParts(startISO);
      if (dPart) setDate(dPart);
      if (tPart) setTime(tPart);

      // End time default +3h if missing
      return { startISO, endISO };
    } catch (e) {
      console.error("Parse error", e);
      return {} as { startISO?: string; endISO?: string };
    }
  };

  const fetchAndPrefill = async () => {
    if (!url) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("firecrawl-scrape", {
        body: { url },
      });
      if (error) throw error;
      const html = (data?.html || "") as string;
      if (!html) {
        toast({ title: "Unable to fetch page", description: "Please check the URL and try again.", variant: "destructive" });
        return;
      }
      parseFromHtml(html);
      toast({ title: "Details fetched", description: "Review and create the event." });
    } catch (e) {
      console.error(e);
      toast({ title: "Fetch failed", description: "Could not fetch details from the URL.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const createEvent = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to create events.", variant: "destructive" });
      navigate("/auth");
      return;
    }
    if (!title || !date || !time || !location) {
      toast({ title: "Missing fields", description: "Title, date, time and location are required.", variant: "destructive" });
      return;
    }
    try {
      setLoading(true);
      const start = new Date(`${date}T${time}:00`);
      const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
      const eventId = crypto.randomUUID();

      const { error } = await supabase.from("user_created_events").insert({
        creator_id: user.id,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
        is_private: false,
        event_id: eventId,
        title,
        description,
        location,
        category,
        image_url: imageUrl || null,
      });
      if (error) throw error;

      toast({ title: "Event created", description: `${title} has been added.` });
      navigate(`/events/${eventId}`);
    } catch (e) {
      console.error(e);
      toast({ title: "Creation failed", description: "We couldn't create the event.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container mx-auto max-w-3xl p-4 space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Add Event from URL</h1>
        <p className="text-muted-foreground">Paste a gig link, fetch details, review and create a public listing.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Source URL</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="url">Event page URL</Label>
            <Input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          </div>
          <Button onClick={fetchAndPrefill} disabled={loading}>
            {loading ? "Fetching..." : "Fetch & Prefill"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Event Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="time">Time</Label>
              <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="location">Location</Label>
            <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="music">Music</SelectItem>
                <SelectItem value="arts">Arts</SelectItem>
                <SelectItem value="comedy">Comedy</SelectItem>
                <SelectItem value="festival">Festival</SelectItem>
                <SelectItem value="sports">Sports</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} />
          </div>
          <div className="flex justify-end">
            <Button onClick={createEvent} disabled={loading}>
              {loading ? "Creating..." : "Create Event"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
