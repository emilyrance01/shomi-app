import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Calendar, MapPin, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ParsedEvent {
  title: string;
  dateText?: string;
  start_date?: string; // ISO
  location: string;
  category: string;
  description?: string;
}

const monthRegex = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;

function parseMarkdownToEvents(md: string, defaults: { date?: string; time?: string; location: string; category: string }): ParsedEvent[] {
  const lines = md.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const events: ParsedEvent[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Heuristic: image alt as potential gig name
    const imageAltMatch = line.match(/^!\[(.*?)\]/);
    if (imageAltMatch && imageAltMatch[1] && !/apply|spotify|free live music/i.test(imageAltMatch[1])) {
      const title = imageAltMatch[1].replace(/\s+/g, ' ').trim();
      // Look ahead a few lines for a date-looking string
      let dateText: string | undefined;
      for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
        if (monthRegex.test(lines[j]) || /\b\d{1,2}\b/.test(lines[j])) {
          dateText = lines[j];
          break;
        }
      }
      events.push({
        title,
        dateText,
        location: defaults.location,
        category: defaults.category,
      });
      continue;
    }

    // Headings as potential gig names
    if (/^#{1,6}\s+/.test(line)) {
      const title = line.replace(/^#{1,6}\s+/, '').trim();
      if (title && !/apply to play|live music/i.test(title)) {
        let dateText: string | undefined;
        for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
          if (monthRegex.test(lines[j])) {
            dateText = lines[j];
            break;
          }
        }
        events.push({ title, dateText, location: defaults.location, category: defaults.category });
      }
    }
  }

  // De-duplicate by title
  const unique = new Map<string, ParsedEvent>();
  for (const ev of events) {
    if (!unique.has(ev.title.toLowerCase())) unique.set(ev.title.toLowerCase(), ev);
  }
  return Array.from(unique.values()).slice(0, 30); // safety cap
}

function toISO(dateText?: string, fallbackDate?: string, fallbackTime = '20:00', tz = 'Australia/Perth') {
  try {
    if (!dateText && fallbackDate) {
      const iso = new Date(`${fallbackDate}T${fallbackTime}:00`).toISOString();
      return iso;
    }
    if (!dateText) return undefined;

    // Very naive parsing; real pages may need manual confirm
    const parsed = new Date(dateText);
    if (!isNaN(parsed.getTime())) return parsed.toISOString();
  } catch {}
  return undefined;
}

export default function ImportEvents() {
  const [url, setUrl] = useState('https://www.indianoceanhotel.com.au/live-music');
  const [loading, setLoading] = useState(false);
  const [raw, setRaw] = useState('');
  const [events, setEvents] = useState<ParsedEvent[]>([]);
  const { toast } = useToast();
  const { user } = useAuth();

  const defaults = useMemo(() => ({
    location: 'Indian Ocean Hotel, 23-27 Hastings St, Scarborough WA',
    category: 'music',
    time: '20:00',
  }), []);

  const fetchGigs = async () => {
    setLoading(true);
    setEvents([]);
    try {
      const { data, error } = await supabase.functions.invoke('firecrawl-scrape', { body: { url } });
      if (error || !data?.success) throw error || new Error('Scrape failed');
      const markdown: string = data.markdown || data.html || '';
      setRaw(markdown);
      const parsed = parseMarkdownToEvents(markdown, defaults);
      setEvents(parsed);
      toast({ title: 'Fetched content', description: `Found ${parsed.length} potential gigs.` });
    } catch (e) {
      console.error(e);
      toast({ title: 'Failed to fetch', description: 'Could not scrape the page', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const createEvents = async () => {
    if (!user) {
      toast({ title: 'Login required', description: 'Please log in first', variant: 'destructive' });
      return;
    }
    if (events.length === 0) {
      toast({ title: 'Nothing to import', description: 'Fetch gigs first' });
      return;
    }
    setLoading(true);
    try {
      // Map to DB rows
      const rows = events.map((e) => ({
        creator_id: user.id,
        event_id: `ioh-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`.slice(0, 64),
        title: e.title,
        description: e.description || 'Imported from Indian Ocean Hotel – live music.',
        location: e.location,
        category: e.category,
        is_private: false,
        start_date: toISO(e.dateText, undefined, defaults.time),
        end_date: toISO(e.dateText, undefined, defaults.time),
      }));

      const { error } = await supabase.from('user_created_events').upsert(rows, { onConflict: 'event_id' });
      if (error) throw error;
      toast({ title: 'Events created', description: `Imported ${rows.length} events.` });
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Import failed', description: e.message || 'Error creating events', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 py-4 border-b">
        <h1 className="text-lg font-semibold">Import Gigs from a Page</h1>
        <p className="text-sm text-muted-foreground">Scrape a page and create public events under your account.</p>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="flex gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="flex-1" />
          <Button onClick={fetchGigs} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            Fetch gigs
          </Button>
        </div>

        {raw && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Scraped Content (preview)</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea value={raw.slice(0, 4000)} readOnly className="h-48" />
            </CardContent>
          </Card>
        )}

        {events.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Parsed Gigs ({events.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {events.map((e, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <div className="mt-1 text-primary"><CheckCircle2 className="h-5 w-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{e.title}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3 flex-wrap">
                      <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{e.dateText || 'TBD'}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span>
                      <span className="uppercase text-[10px] tracking-wide">{e.category}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-2 flex justify-end">
                <Button onClick={createEvents} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Create {events.length} events
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="text-right">
          <Button variant="outline" asChild>
            <Link to="/event-history">Go to Calendar</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
