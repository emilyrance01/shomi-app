import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";


import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EventMap from "@/components/EventMap";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Bell, LogOut, Plus, Search as SearchIcon, Sparkles, X, Users, UserPlus, Mail, Check, XIcon } from "lucide-react";
import { UniversalSearch } from "@/components/UniversalSearch";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { StoriesBar } from "@/components/StoriesBar";
import { getEventImageOverride } from "@/lib/imageOverrides";
import { filterUpcomingEvents } from "@/lib/eventUtils";
import { useRecommendations } from '@/hooks/useRecommendations';
import { sampleEvents } from "@/data/sampleEvents";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import NotificationsPanel from "@/components/NotificationsPanel";
import { useEventReminders } from "@/hooks/useEventReminders";
import { Card, CardContent } from "@/components/ui/card";
import { SocialFeed } from "@/components/SocialFeed";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Initialize event reminders system
  useEventReminders();

  // Dashboard filters/search state - MOVED BEFORE CONDITIONAL RETURN
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [distance, setDistance] = useState<number[]>([10]);
  const [fetchedEvents, setFetchedEvents] = useState<any[]>([]);
  const [mapEvents, setMapEvents] = useState<any[]>([]);
  const [showWelcome, setShowWelcome] = useState(searchParams.get('welcome') === 'true');
  const [profile, setProfile] = useState<any>(null);
  const [followingCount, setFollowingCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [pendingFollowRequests, setPendingFollowRequests] = useState(0);
  const [pendingInvites, setPendingInvites] = useState<any[]>([]);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Dashboard - Shomi"; // SEO title
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();
        setProfile(data);

        // Fetch following count (accepted only)
        const { count: fCount } = await supabase
          .from('user_follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', user.id)
          .eq('status', 'accepted');
        setFollowingCount(fCount || 0);

        // Fetch followers count (accepted only)
        const { count: frCount } = await supabase
          .from('user_follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', user.id)
          .eq('status', 'accepted');
        setFollowersCount(frCount || 0);

        // Fetch pending follow requests count
        const { count: pendingCount } = await supabase
          .from('user_follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', user.id)
          .eq('status', 'pending');
        setPendingFollowRequests(pendingCount || 0);
      }
    };
    fetchProfile();
  }, [user]);

  const handleCloseWelcome = () => {
    setShowWelcome(false);
    searchParams.delete('welcome');
    setSearchParams(searchParams);
  };

  // Fetch pending invites
  useEffect(() => {
    if (!user) return;
    const fetchInvites = async () => {
      const { data: invites } = await supabase
        .from('event_invitations')
        .select('*')
        .eq('invited_user_id', user.id)
        .eq('status', 'pending');

      if (!invites || invites.length === 0) { setPendingInvites([]); return; }

      const eventIds = [...new Set(invites.map(i => i.event_id))];
      const inviterIds = [...new Set(invites.map(i => i.invited_by_user_id))];

      const [{ data: events }, { data: inviters }] = await Promise.all([
        supabase.from('user_created_events').select('event_id, title, location, start_date, image_url').in('event_id', eventIds),
        supabase.from('profiles').select('user_id, display_name').in('user_id', inviterIds),
      ]);

      const eventMap = Object.fromEntries((events || []).map(e => [e.event_id, e]));
      const inviterMap = Object.fromEntries((inviters || []).map(p => [p.user_id, p.display_name]));

      setPendingInvites(invites.map(inv => ({
        ...inv,
        event: eventMap[inv.event_id],
        inviterName: inviterMap[inv.invited_by_user_id] || 'Someone',
      })));
    };
    fetchInvites();
  }, [user]);

  const handleInviteRSVP = async (inviteId: string, eventId: string, response: 'accepted' | 'declined') => {
    if (!user) return;
    setRespondingTo(inviteId);
    try {
      await supabase.from('event_invitations').update({ status: response }).eq('id', inviteId);
      if (response === 'accepted') {
        await supabase.from('event_attendees').insert({ event_id: eventId, user_id: user.id, status: 'going' });
        await supabase.from('user_events').upsert({ event_id: eventId, user_id: user.id, status: 'going' }, { onConflict: 'event_id,user_id' });
        toast({ title: 'Accepted!', description: 'Event added to your calendar.' });
      } else {
        toast({ title: 'Declined', description: 'Invitation declined.' });
      }
      setPendingInvites(prev => prev.filter(i => i.id !== inviteId));
    } catch (err) {
      console.error('RSVP error:', err);
      toast({ title: 'Error', description: 'Could not respond to invite.', variant: 'destructive' });
    } finally {
      setRespondingTo(null);
    }
  };
  if (!user) return <Navigate to="/auth" replace />;

  const handleLogout = async () => {
    try {
      await signOut();
    } finally {
      // Force redirect to signed-out homepage to avoid any stale auth state
      window.location.replace('/');
    }
  };

  // Parallax hero image state
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroScroll, setHeroScroll] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const started = Math.max(0, -rect.top);
      const total = Math.max(1, rect.height); // avoid divide by zero
      const p = Math.min(1, Math.max(0, started / total));
      setHeroScroll(p);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        // Fetch personal events
        const { data: personalEvents, error: personalError } = await supabase
          .from('user_created_events')
          .select('*')
          .order('start_date', { ascending: true });
        
        if (personalError) throw personalError;

        // Fetch hosted events (business events) - include all approved published events
        const { data: hostedEvents, error: hostedError } = await supabase
          .from('hosted_events')
          .select('*')
          .eq('status', 'published')
          .eq('approval_status', 'approved')
          .order('start_date', { ascending: true });

        if (hostedError) throw hostedError;

        // Combine both types of events
        const allEvents = [
          ...(personalEvents || []),
          ...(hostedEvents || [])
        ];
        
        setFetchedEvents(allEvents);
      } catch (e) {
        console.error('Failed to load events', e);
      }
    };
    fetchEvents();

    // Set up real-time subscription for new hosted events
    const hostedEventsChannel = supabase
      .channel('hosted-events')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'hosted_events',
          filter: 'status=eq.published'
        }, 
        () => {
          // Refetch events when a new event is published
          fetchEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(hostedEventsChannel);
    };
  }, [user?.id]);

  const combinedEvents = useMemo(() => {
    const mappedFetched = fetchedEvents.map((e: any) => ({
      id: e.event_id,
      title: e.title,
      description: e.description || '',
      category: e.category || 'music',
      location: e.location || '',
      date: e.start_date ? format(new Date(e.start_date), 'EEE d MMM yyyy') : '',
      time: e.start_date ? format(new Date(e.start_date), 'h:mm a') : '',
      image: getEventImageOverride(e.title, ((e.image_url || '').replace(/\s*\(full:.*\)\s*$/, '').trim()) || '/lovable-uploads/04abc4ec-7cde-4afd-ab52-792f7dd5668a.png'),
      attendees: [],
      maxAttendees: 500,
      host: { name: 'Event Host' },
      latitude: e.latitude ? Number(e.latitude) : undefined,
      longitude: e.longitude ? Number(e.longitude) : undefined,
      start_ts: e.start_date ? new Date(e.start_date).getTime() : 0,
      price: e.ticket_price ? `$${e.ticket_price}` : 'Free',
    }));
    const tylerOnly = sampleEvents.filter((e) => /tyler/i.test(e.title));
    const allEvents = [...mappedFetched, ...tylerOnly];
    // Filter out past events from main dashboard - only show upcoming events
    return filterUpcomingEvents(allEvents);
  }, [fetchedEvents]);

  // Use recommendations hook for smart event ordering
  const { recommendedEvents, getNearbyEvents } = useRecommendations(combinedEvents);
  
  const categories = useMemo(() => Array.from(new Set(combinedEvents.map(e => e.category))), [combinedEvents]);
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedEvents.filter(e =>
      (selectedCategory === 'all' || e.category === selectedCategory) &&
      (q === '' || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.location.toLowerCase().includes(q))
    );
  }, [searchQuery, selectedCategory, combinedEvents]);

  // Get location-based nearby events
  const nearbyEvents = useMemo(() => getNearbyEvents(25), [getNearbyEvents]);

  // Patch specific known events with precise location/category so they appear on the map
  const normalize = (s?: string) => (s || '').toLowerCase().replace(/–|—|-/g, ' ').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  type Override = { matchers: string[]; address: string; category?: string };
  const OVERRIDES: Override[] = [
    { matchers: [normalize('fremantle'), normalize('dockers')], address: '333 Victoria Park Drive, Burswood WA 6100', category: 'sports' },
    { matchers: [
      normalize('The ARRIVAL So Last Minute Tour – A Party Planning Committee Special'),
      normalize('The ARRIVAL So Last Minute Tour - A Party Planning Committee Special'),
    ], address: '23/27 Hastings St, Scarborough WA 6019', category: 'music' },
  ];
  const findOverride = (title?: string) => OVERRIDES.find(o => o.matchers.some(m => normalize(title).includes(m)));
  useEffect(() => {
    const run = async () => {
      const used = new Map<string, { lat: number, lon: number }>();
      for (const ev of filteredEvents) {
        const ov = findOverride(ev.title);
        if (!ov || used.has(ov.address)) continue;
        try {
          const { data: geo } = await supabase.functions.invoke('geocode-address', { body: { address: ov.address } });
          if (geo?.latitude && geo?.longitude) used.set(ov.address, { lat: Number(geo.latitude), lon: Number(geo.longitude) });
        } catch {}
      }
      const patched = filteredEvents.map((ev) => {
        const ov = findOverride(ev.title);
        if (!ov) return ev;
        const coords = used.get(ov.address);
        if (!coords) return ev;
        return { ...ev, location: ov.address, latitude: coords.lat, longitude: coords.lon, category: ov.category || ev.category };
      });
      setMapEvents(patched);
    };
    run();
  }, [filteredEvents]);

  const newEvents = useMemo(() => {
    return combinedEvents
      .slice()
      .sort((a: any, b: any) => (b.start_ts || 0) - (a.start_ts || 0));
  }, [combinedEvents]);

  const popularWithFriends = useMemo(() => {
    return combinedEvents
      .filter((e: any) => (e.attendees?.length || 0) > 0)
      .slice()
      .sort((a: any, b: any) => (b.attendees?.length || 0) - (a.attendees?.length || 0));
  }, [combinedEvents]);

  const newsItems = useMemo(() => (
    [
      { id: 'news1', title: 'Latest news', image: '/lovable-uploads/569ec7bd-85e3-40d2-a668-ff6135a530a2.png', to: '/blog' },
      { id: 'news2', title: 'Guides & inspiration', image: '/lovable-uploads/5a463b33-8469-460d-8108-34ac7ce9287f.png', to: '/blog' },
    ]
  ), []);

  return (
    <div className="min-h-screen bg-gradient-background">
      <section ref={heroRef} className="relative">
        <img
          src="/lovable-uploads/f9795e08-4e08-4310-b266-142c58523eab.png"
          alt="Discover events hero"
          className="w-full h-56 md:h-72 lg:h-96 object-cover"
          loading="eager"
          style={{ objectPosition: `50% ${heroScroll * 40}%` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent" />

        {/* Overlay header */}
        <div className="absolute top-0 left-0 right-0 z-30" style={{ paddingTop: '12px' }}>
          <div className="px-4 md:px-6 lg:px-8 py-2 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img
                src="/lovable-uploads/980fe91a-8e40-465f-a9c2-bea85434e9c7.png"
                alt="Shomi logo"
                className="h-8 w-8 rounded-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="flex items-center space-x-2">
              <NotificationsPanel />
            </div>
          </div>
        </div>

        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="w-[92%] md:w-2/3 lg:w-1/2 pointer-events-auto">
            <UniversalSearch onEventSearch={setSearchQuery} />
          </div>
        </div>
      </section>

      {/* Welcome Banner */}
      {showWelcome && (
        <div className="px-4 md:px-6 lg:px-8 pt-6 animate-in fade-in slide-in-from-top-4 duration-500">
          <Card className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
            <CardContent className="p-6 md:p-8">
              <button
                onClick={handleCloseWelcome}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close welcome banner"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="flex items-start gap-4">
                <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/20">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                      Welcome to Shomi, {profile?.display_name || 'friend'}! 🎉
                    </h2>
                    <p className="text-muted-foreground mt-2">
                      Your account is all set up and ready to go. Start discovering amazing events happening near you!
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      onClick={() => navigate('/preferences')}
                      variant="default"
                      className="bg-gradient-primary"
                    >
                      Customize Preferences
                    </Button>
                    <Button
                      onClick={() => navigate('/profile')}
                      variant="outline"
                    >
                      Complete Profile
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <main className="pt-8 md:pt-12">
        <div className="px-4 md:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
          {/* Tabs */}
          <Tabs defaultValue="discover" className="w-full">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="discover">Discover</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="top">Top Picks</TabsTrigger>
              <TabsTrigger value="invites" className="relative">
                Invites
                {pendingInvites.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center">
                    {pendingInvites.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="discover" className="space-y-6">
              <div className="flex justify-end">
                <div className="inline-flex rounded-md border bg-card p-0.5">
                  <Button size="sm" variant={viewMode === 'list' ? 'default' : 'ghost'} onClick={() => setViewMode('list')}>List</Button>
                  <Button size="sm" variant={viewMode === 'map' ? 'default' : 'ghost'} onClick={() => setViewMode('map')}>Map</Button>
                </div>
              </div>
              {viewMode === 'map' ? (
                <div className="h-[500px] rounded-xl overflow-hidden border">
                  <EventMap
                    events={mapEvents
                      .filter((e) => e.latitude && e.longitude)
                      .map((e) => ({
                        id: e.id,
                        title: e.title,
                        description: e.description,
                        category: e.category,
                        location: e.location,
                        start_date: e.date,
                        latitude: e.latitude!,
                        longitude: e.longitude!,
                      }))}
                    onEventClick={(event) => {
                      navigate(`/events/${event.id}`);
                    }}
                  />
                </div>
              ) : (
                <>
                  {/* Stories - venues / organisers */}
                  <section aria-label="Stories">
                    <StoriesBar />
                  </section>

                   {/* Events Near You */}
                   <section aria-label="Events Near You" className="space-y-2">
                     <h3 className="text-sm font-medium text-foreground">Events Near You</h3>
           <div className="flex gap-3 overflow-x-auto scrollbar-none py-1" style={{ WebkitOverflowScrolling: 'touch' }}>
             {nearbyEvents.slice(0, 12).map((e) => (
               <Link to={`/events/${e.id}`} key={e.id} className="min-w-[220px] w-[220px] flex-shrink-0 rounded-xl overflow-hidden bg-card border hover:shadow-hover">
                 <div className="aspect-[4/3] relative">
                   <img src={e.image} alt={e.title} className="w-full h-full object-cover" loading="lazy" />
                   <div className="absolute inset-0 bg-black/10" />
                 </div>
                 <div className="p-2 h-[60px]">
                   <p className="text-[9px] text-muted-foreground leading-tight truncate min-h-[14px]">{e.date}</p>
                   <p className="text-[11px] font-medium leading-snug line-clamp-2 min-h-[28px]">{e.title}</p>
                 </div>
               </Link>
             ))}
           </div>
                   </section>

                  {/* New */}
                  <section aria-label="New" className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">New</h3>
          <div className="flex gap-3 overflow-x-auto scrollbar-none py-1" style={{ WebkitOverflowScrolling: 'touch' }}>
            {newEvents.slice(0, 12).map((e: any) => (
              <Link to={`/events/${e.id}`} key={e.id} className="min-w-[calc(50%-0.375rem)] sm:min-w-[220px] rounded-xl overflow-hidden bg-card border hover:shadow-hover">
                <div className="aspect-[4/3] relative">
                  <img src={e.image} alt={e.title} className="w-full h-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-black/10" />
                </div>
                <div className="p-2 h-[60px]">
                  <p className="text-[9px] text-muted-foreground leading-tight truncate min-h-[14px]">{e.date}</p>
                  <p className="text-[11px] font-medium leading-snug line-clamp-2 min-h-[28px]">{e.title}</p>
                </div>
              </Link>
            ))}
          </div>
                  </section>

                  {/* Popular with friends */}
                  {popularWithFriends.length > 0 && (
                    <section aria-label="Popular with friends" className="space-y-2">
                      <h3 className="text-sm font-medium text-foreground">Popular with friends</h3>
            <div className="flex gap-3 overflow-x-auto scrollbar-none py-1" style={{ WebkitOverflowScrolling: 'touch' }}>
              {popularWithFriends.slice(0, 12).map((e: any) => (
                <Link to={`/events/${e.id}`} key={e.id} className="min-w-[calc(50%-0.375rem)] sm:min-w-[220px] rounded-xl overflow-hidden bg-card border hover:shadow-hover">
                  <div className="aspect-[4/3] relative">
                    <img src={e.image} alt={e.title} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/10" />
                  </div>
                  <div className="p-2 h-[60px]">
                    <p className="text-[9px] text-muted-foreground leading-tight truncate min-h-[14px]">{e.date}</p>
                    <p className="text-[11px] font-medium leading-snug line-clamp-2 min-h-[28px]">{e.title}</p>
                  </div>
                </Link>
              ))}
            </div>
                    </section>
                  )}

                  {/* Latest news */}
                  <section aria-label="Latest news" className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">Latest news</h3>
            <div className="flex gap-3 overflow-x-auto scrollbar-none py-1" style={{ WebkitOverflowScrolling: 'touch' }}>
              {newsItems.map((n) => (
                <Link to={n.to} key={n.id} className="min-w-[calc(50%-0.375rem)] sm:min-w-[220px] rounded-xl overflow-hidden bg-card border hover:shadow-hover">
                  <div className="aspect-[4/3] relative">
                    <img src={n.image} alt={`${n.title} card`} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/10" />
                  </div>
                  <div className="p-1.5">
                    <p className="text-[11px] font-medium leading-snug line-clamp-2 min-h-[28px]">{n.title}</p>
                  </div>
                </Link>
              ))}
            </div>
                  </section>

                </>
              )}
            </TabsContent>

            <TabsContent value="upcoming" className="space-y-2">
              <div role="list" className="rounded-lg border bg-card divide-y divide-border">
                {filteredEvents.slice(0, 12).map((e) => (
                  <Link
                    to={`/events/${e.id}`}
                    key={e.id}
                    role="listitem"
                    className="flex items-center gap-3 p-2 hover:bg-muted/30 transition-colors"
                  >
                    <div className="h-14 w-20 rounded-md overflow-hidden bg-muted flex-shrink-0">
                      <img src={e.image} alt={`${e.title} event image`} className="h-full w-full object-cover" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-muted-foreground truncate">{e.date}{e.time ? ` · ${e.time}` : ''}</p>
                      <h4 className="text-sm font-medium leading-tight truncate text-foreground">{e.title}</h4>
                      {e.location && (
                        <p className="text-[10px] text-muted-foreground truncate">{e.location}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="top" className="space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {recommendedEvents.slice(0, 12).map((e) => (
                  <Link to={`/events/${e.id}`} key={e.id} className="rounded-xl overflow-hidden bg-card border hover:shadow-hover hover-scale">
                    <div className="aspect-[4/3] relative">
                      <img src={e.image} alt={e.title} className="w-full h-full object-cover" loading="lazy" />
                      <div className="absolute inset-0 bg-black/10" />
                    </div>
                    <div className="p-2 h-[60px]">
                      <p className="text-[9px] text-muted-foreground leading-tight truncate min-h-[14px]">{e.date}</p>
                      <p className="text-[11px] font-medium leading-snug line-clamp-2 min-h-[28px]">{e.title}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="invites" className="space-y-3">
              {pendingInvites.length === 0 ? (
                <div className="text-center py-12">
                  <Mail className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No pending invites</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingInvites.map((invite) => (
                    <Card key={invite.id} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex gap-3">
                          {invite.event?.image_url && (
                            <div className="h-16 w-20 rounded-md overflow-hidden bg-muted flex-shrink-0">
                              <img src={invite.event.image_url} alt="" className="h-full w-full object-cover" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{invite.event?.title || 'Event'}</p>
                            {invite.event?.start_date && (
                              <p className="text-xs text-muted-foreground">{format(new Date(invite.event.start_date), 'EEE d MMM · h:mm a')}</p>
                            )}
                            {invite.event?.location && (
                              <p className="text-xs text-muted-foreground truncate">{invite.event.location}</p>
                            )}
                            <p className="text-xs text-muted-foreground mt-1">Invited by {invite.inviterName}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <Button
                            size="sm"
                            className="flex-1 gap-1"
                            disabled={respondingTo === invite.id}
                            onClick={() => handleInviteRSVP(invite.id, invite.event_id, 'accepted')}
                          >
                            <Check className="h-3.5 w-3.5" /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 gap-1"
                            disabled={respondingTo === invite.id}
                            onClick={() => handleInviteRSVP(invite.id, invite.event_id, 'declined')}
                          >
                            <XIcon className="h-3.5 w-3.5" /> Decline
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Social Feed - Friends' Posts */}
          <section aria-label="Friends' posts" className="space-y-3 pt-4">
            <h3 className="text-lg font-semibold">What your friends are up to</h3>
            <SocialFeed />
          </section>
        </div>
      </main>

      <Link to="/create-event" className="fixed right-4 bottom-safe-24 z-30">
        <Button className="rounded-full bg-primary text-primary-foreground shadow-glow gap-2">
          <Plus className="h-4 w-4" />
          Create Event
        </Button>
      </Link>


    </div>
  );
}
