import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft } from "lucide-react";

const GENRES = [
  { id: "sports", label: "Sports" },
  { id: "concerts", label: "Concerts" },
  { id: "local_gigs", label: "Local gigs" },
  { id: "art", label: "Art" },
  { id: "culture", label: "Culture" },
  { id: "food", label: "Food & Drink" },
];

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const TIME_OF_DAY = ["morning", "afternoon", "evening", "night"] as const;
const CROWD_SIZES = ["intimate", "medium", "large"] as const;
const ACCESSIBILITY = ["wheelchair", "hearing", "visual"] as const;

type Day = typeof DAYS[number];
type TimeOfDay = typeof TIME_OF_DAY[number];

type PreferencesRow = {
  id: string;
  user_id: string;
  genres: string[];
  interests: string[];
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  max_distance_km: number | null;
  budget_min: number | null;
  budget_max: number | null;
  days: Day[];
  time_of_day: TimeOfDay[];
  crowd_size: string[];
  accessibility: string[];
  notifications: { email_recommendations?: boolean; push_recommendations?: boolean };
};

export default function Preferences() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // SEO
  useEffect(() => {
    document.title = "Event Preferences | Shomi";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Set your event preferences and genres to get smarter recommendations.");
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${window.location.origin}/preferences`);
  }, []);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rowId, setRowId] = useState<string | null>(null);

  // Form state
  const [genres, setGenres] = useState<string[]>([]);
  const [location, setLocation] = useState("");
  const [maxDistance, setMaxDistance] = useState<number>(25);
  const [budget, setBudget] = useState<[number, number]>([0, 1000]);
  const [days, setDays] = useState<Day[]>(["fri", "sat"]);
  const [times, setTimes] = useState<TimeOfDay[]>(["evening"]);
  const [crowd, setCrowd] = useState<string[]>([]);
  const [access, setAccess] = useState<string[]>([]);
  const [emailRecs, setEmailRecs] = useState(true);
  const [pushRecs, setPushRecs] = useState(true);

  const isLoggedIn = useMemo(() => !!user?.id, [user]);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Load preferences error", error);
      }

      if (data) {
        const d = data as unknown as PreferencesRow;
        setRowId(d.id);
        setGenres(d.genres ?? []);
        setLocation(d.location ?? "");
        setMaxDistance(d.max_distance_km ?? 25);
        setBudget([Number(d.budget_min ?? 0), Number(d.budget_max ?? 1000)]);
        setDays((d.days ?? []) as Day[]);
        setTimes((d.time_of_day ?? []) as TimeOfDay[]);
        setCrowd(d.crowd_size ?? []);
        setAccess(d.accessibility ?? []);
        setEmailRecs(d.notifications?.email_recommendations ?? true);
        setPushRecs(d.notifications?.push_recommendations ?? true);
      }
      setLoading(false);
    };
    load();
  }, [user?.id]);

  const toggleInArray = <T extends string>(value: T, setter: (updater: (prev: T[]) => T[]) => void) => {
    setter((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  };
  const onSave = async () => {
    if (!user?.id) return;
    setSaving(true);

    const payload = {
      user_id: user.id,
      genres,
      interests: genres, // keep in sync for early recs
      location: location || null,
      latitude: null,
      longitude: null,
      max_distance_km: maxDistance,
      budget_min: budget[0],
      budget_max: budget[1],
      days,
      time_of_day: times,
      crowd_size: crowd,
      accessibility: access,
      notifications: { email_recommendations: emailRecs, push_recommendations: pushRecs },
    } as const;

    const { error } = rowId
      ? await supabase.from("user_preferences").update(payload).eq("id", rowId)
      : await supabase.from("user_preferences").insert(payload);

    setSaving(false);

    if (error) {
      console.error("Save preferences error", error);
      toast({ title: "Could not save preferences", description: error.message });
      return;
    }

    toast({ title: "Preferences saved", description: "Your recommendations will improve immediately." });
  };

  if (!isLoggedIn) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold">Event Preferences</h1>
        <p className="text-muted-foreground mt-2">Please sign in to manage your preferences.</p>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <header className="mb-6">
        <Link 
          to="/profile" 
          className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-3xl font-bold">Event Preferences</h1>
        <p className="text-muted-foreground">Tell us what you like so we can recommend the best events for you.</p>
      </header>

      <section className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Genres</CardTitle>
            <CardDescription>Select your go-to genres</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GENRES.map((g) => (
                <label key={g.id} className="flex items-center space-x-2">
                  <Checkbox
                    checked={genres.includes(g.id)}
                    onCheckedChange={() => toggleInArray<string>(g.id, setGenres)}
                    aria-label={g.label}
                  />
                  <span>{g.label}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Location & radius</CardTitle>
            <CardDescription>Where should we look, and how far?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="pref-location">Preferred location</Label>
              <Input
                id="pref-location"
                placeholder="e.g., Sydney, Melbourne, Brisbane"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Max distance</Label>
                <span className="text-sm text-muted-foreground">{maxDistance} km</span>
              </div>
              <Slider
                value={[maxDistance]}
                min={1}
                max={100}
                step={1}
                onValueChange={(v) => setMaxDistance(v[0] ?? 25)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Budget</CardTitle>
            <CardDescription>Set your preferred price range</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">${budget[0]}</span>
              <span className="text-sm text-muted-foreground">${budget[1]}</span>
            </div>
            <Slider value={budget} min={0} max={1000} step={10} onValueChange={(v) => setBudget([v[0] ?? 0, v[1] ?? 1000])} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Days & time</CardTitle>
            <CardDescription>When do you usually go out?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-2 block">Days</Label>
              <div className="flex flex-wrap gap-3">
                {DAYS.map((d) => (
                  <label key={d} className="flex items-center space-x-2">
                    <Checkbox checked={days.includes(d)} onCheckedChange={() => toggleInArray<Day>(d, setDays)} />
                    <span className="capitalize">{d}</span>
                  </label>
                ))}
              </div>
            </div>
            <Separator />
            <div>
              <Label className="mb-2 block">Time of day</Label>
              <div className="flex flex-wrap gap-3">
                {TIME_OF_DAY.map((t) => (
                  <label key={t} className="flex items-center space-x-2">
                    <Checkbox checked={times.includes(t)} onCheckedChange={() => toggleInArray<TimeOfDay>(t, setTimes)} />
                    <span className="capitalize">{t}</span>
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Crowd & accessibility</CardTitle>
            <CardDescription>Choose your vibe and needs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-2 block">Preferred crowd size</Label>
              <div className="flex flex-wrap gap-3">
                {CROWD_SIZES.map((c) => (
                  <label key={c} className="flex items-center space-x-2">
                    <Checkbox checked={crowd.includes(c)} onCheckedChange={() => toggleInArray<string>(c, setCrowd)} />
                    <span className="capitalize">{c}</span>
                  </label>
                ))}
              </div>
            </div>
            <Separator />
            <div>
              <Label className="mb-2 block">Accessibility</Label>
              <div className="flex flex-wrap gap-3">
                {ACCESSIBILITY.map((a) => (
                  <label key={a} className="flex items-center space-x-2">
                    <Checkbox checked={access.includes(a)} onCheckedChange={() => toggleInArray<string>(a, setAccess)} />
                    <span className="capitalize">{a.replace("_", " ")}</span>
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Stay in the loop</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email recommendations</Label>
                <p className="text-sm text-muted-foreground">Occasional emails with top picks</p>
              </div>
              <Switch checked={emailRecs} onCheckedChange={(v) => setEmailRecs(Boolean(v))} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Push recommendations</Label>
                <p className="text-sm text-muted-foreground">Get notified about hot nearby events</p>
              </div>
              <Switch checked={pushRecs} onCheckedChange={(v) => setPushRecs(Boolean(v))} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate('/profile')}>Back to Profile</Button>
          <Button onClick={onSave} disabled={saving || loading}>
            {saving ? "Saving..." : "Save preferences"}
          </Button>
        </div>
      </section>
    </main>
  );
}
