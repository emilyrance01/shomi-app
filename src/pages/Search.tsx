import { useState, useEffect, useMemo } from 'react';
import { Search as SearchIcon, ArrowLeft, Calendar, MessageSquare, Bell, User, Users, Heart, MapPin, Clock, UserPlus, UserMinus, UserCheck, Loader2, Map as MapIcon, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import EventMap from '@/components/EventMap';

import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';

interface SearchEvent {
  id: string;
  title: string;
  description?: string;
  location: string;
  start_date: string;
  end_date: string;
  category?: string;
  creator_id?: string;
  is_private?: boolean;
  max_capacity?: number;
  latitude?: number;
  longitude?: number;
  ticket_price?: number;
  currency?: string;
  price?: string;
}

interface SearchProfile {
  id: string;
  user_id: string;
  display_name?: string;
  email?: string;
  bio?: string;
  location?: string;
  interests?: string[];
  avatar_url?: string;
  isFollowing?: boolean;
  followStatus?: 'none' | 'pending' | 'accepted' | 'declined';
}

const Search = () => {
  const [showTopNav, setShowTopNav] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('events');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');
  const [events, setEvents] = useState<SearchEvent[]>([]);
  const [profiles, setProfiles] = useState<SearchProfile[]>([]);
  const [hosts, setHosts] = useState<{ id: string; user_id: string; organization_name: string; verification_status: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [timeRange, setTimeRange] = useState<'any' | 'today' | 'weekend' | 'week' | '30days'>('any');
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [startAfter, setStartAfter] = useState<string>('');

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const parsePrice = (ev: SearchEvent): number | null => {
      if (typeof (ev as any).ticket_price === 'number') return (ev as any).ticket_price as number;
      const text = String((ev as any).price || ev.description || '');
      const match = text.match(/\$?\s*([0-9]+(?:\.[0-9]{1,2})?)/i);
      return match ? parseFloat(match[1]) : null;
    };

    let list = events.filter(e =>
      (selectedCategory === 'all' || (e.category || '').toLowerCase() === selectedCategory) &&
      (q === '' || e.title.toLowerCase().includes(q) || (e.description || '').toLowerCase().includes(q) || (e.location || '').toLowerCase().includes(q))
    );

    if (freeOnly) {
      list = list.filter((e) => {
        const p = parsePrice(e);
        if (p !== null) return p === 0;
        return /free/i.test(String((e as any).price || '')) || /free/i.test(String(e.description || ''));
      });
    } else {
      // Apply price range when not filtering by free only
      const [minP, maxP] = priceRange;
      list = list.filter((e) => {
        const p = parsePrice(e);
        if (p === null) return true; // keep if no price info
        return p >= minP && p <= maxP;
      });
    }

    if (timeRange !== 'any') {
      const now = new Date();
      const end = new Date(now);
      if (timeRange === 'week') end.setDate(now.getDate() + 7);
      if (timeRange === '30days') end.setDate(now.getDate() + 30);
      list = list.filter(e => {
        const d = new Date(e.start_date);
        if (isNaN(d.getTime())) return true;
        switch (timeRange) {
          case 'today':
            return d.toDateString() === now.toDateString();
          case 'weekend':
            return d.getDay() === 6 || d.getDay() === 0; // Sat or Sun
          case 'week':
            return d >= now && d <= end;
          case '30days':
            return d >= now && d <= end;
          default:
            return true;
        }
      });
    }

    if (startAfter) {
      const [sh, sm] = startAfter.split(':').map((n) => parseInt(n || '0', 10));
      const minSel = (isNaN(sh) ? 0 : sh) * 60 + (isNaN(sm) ? 0 : sm);
      list = list.filter(e => {
        const d = new Date(e.start_date);
        if (isNaN(d.getTime())) return true;
        const minEv = d.getHours() * 60 + d.getMinutes();
        return minEv >= minSel;
      });
    }

    if (distanceKm > 0 && userLocation) {
      list = list.filter(e => e.latitude && e.longitude && calculateDistance(userLocation[1], userLocation[0], e.latitude!, e.longitude!) <= distanceKm);
    }

    return list;
  }, [events, selectedCategory, searchQuery, freeOnly, priceRange, timeRange, startAfter, distanceKm, userLocation]);
  
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  

  // Fix locations for known events so they show precisely on the map
  const normalize = (s?: string) => (s || '').toLowerCase().replace(/–|—|-/g, ' ').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  type Override = { matchers: string[]; address: string; category?: string };
  const OVERRIDES: Override[] = [
    {
      matchers: [
        normalize('The ARRIVAL So Last Minute Tour – A Party Planning Committee Special'),
        normalize('The ARRIVAL So Last Minute Tour - A Party Planning Committee Special'),
      ],
      address: '23/27 Hastings St, Scarborough WA 6019',
      category: 'music',
    },
    {
      matchers: [normalize('fremantle'), normalize('fremantle game'), normalize('dockers')],
      address: '333 Victoria Park Drive, Burswood WA 6100',
      category: 'sports',
    },
  ];
  async function ensurePreciseLocation(list: SearchEvent[]): Promise<SearchEvent[]> {
    const findOverride = (title?: string) => OVERRIDES.find(o => o.matchers.some(m => normalize(title).includes(m)));
    const needsFix = list.some(ev => (!ev.latitude || !ev.longitude) && !!findOverride(ev.title));
    if (!needsFix) return list;
    // Geocode by unique addresses in overrides used
    const used = new Map<string, { lat: number, lon: number }>();
    for (const ev of list) {
      const ov = findOverride(ev.title);
      if (!ov || used.has(ov.address)) continue;
      try {
        const { data: geo } = await supabase.functions.invoke('geocode-address', { body: { address: ov.address } });
        if (geo?.latitude && geo?.longitude) {
          used.set(ov.address, { lat: Number(geo.latitude), lon: Number(geo.longitude) });
        }
      } catch {}
    }
    const updated = await Promise.all(list.map(async (ev) => {
      const ov = findOverride(ev.title);
      if (!ov) return ev;
      const coords = used.get(ov.address);
      if (!coords) return ev;
      const patched = { ...ev, location: ov.address, latitude: coords.lat, longitude: coords.lon, category: ov.category || ev.category };
      if (user && ev.creator_id === user.id) {
        try {
          await supabase.from('user_created_events')
            .update({ location: ov.address, latitude: coords.lat, longitude: coords.lon, category: ov.category })
            .eq('event_id', ev.id)
            .eq('creator_id', user.id);
        } catch {}
      }
      return patched;
    }));
    return updated;
  }

  // Scroll detection for navigation
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // Scrolling down - hide top nav
        setShowTopNav(false);
      } else if (currentScrollY < lastScrollY) {
        // Scrolling up - show top nav
        setShowTopNav(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Search function
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setEvents([]);
      setProfiles([]);
      return;
    }

    setLoading(true);
    try {
      // Search personal events
      const { data: personalEvents, error: personalError } = await supabase
        .from('user_created_events')
        .select('*')
        .or(`title.ilike.%${query}%, description.ilike.%${query}%, location.ilike.%${query}%, category.ilike.%${query}%`)
        .eq('is_private', false)
        .order('created_at', { ascending: false })
        .limit(20);

      if (personalError) throw personalError;

      // Search hosted events (business events)
      const { data: hostedEvents, error: hostedError } = await supabase
        .from('hosted_events')
        .select('*')
        .or(`title.ilike.%${query}%, description.ilike.%${query}%, location.ilike.%${query}%, category.ilike.%${query}%`)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(20);

      if (hostedError) throw hostedError;

      // Combine both types of events
      const eventsData = [
        ...(personalEvents || []),
        ...(hostedEvents || [])
      ];

      // Search profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, user_id, display_name, bio, location, interests, avatar_url')
        .or(`display_name.ilike.%${query}%, bio.ilike.%${query}%, location.ilike.%${query}%`)
        .order('created_at', { ascending: false })
        .limit(20);

      if (profilesError) throw profilesError;

      // Check following status for profiles
      if (user && profilesData) {
        const profilesWithFollowStatus = await Promise.all(
          profilesData.map(async (profile) => {
            if (profile.user_id === user.id) {
              return { ...profile, isFollowing: false, followStatus: 'none' as const };
            }
            
            const { data: followData } = await supabase
              .from('user_follows')
              .select('id, status')
              .eq('follower_id', user.id)
              .eq('following_id', profile.user_id)
              .single();

            return { 
              ...profile, 
              isFollowing: followData?.status === 'accepted',
              followStatus: (followData?.status || 'none') as SearchProfile['followStatus']
            };
          })
        );
        setProfiles(profilesWithFollowStatus);
      } else {
        setProfiles(profilesData || []);
      }

      const patchedEvents = await ensurePreciseLocation(eventsData || []);
      setEvents(patchedEvents);

      // Search hosts (may be limited by RLS; we'll show what is permitted)
      try {
        const { data: hostsData } = await supabase
          .from('hosts')
          .select('id, user_id, organization_name, verification_status')
          .or(`organization_name.ilike.%${query}%`)
          .limit(20);
        setHosts(hostsData || []);
      } catch (e) {
        setHosts([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search Error",
        description: "Failed to search. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, user]);

  // Initial fetch to populate map with public events
  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        // Fetch personal events
        const { data: personalEvents, error: personalError } = await supabase
          .from('user_created_events')
          .select('*')
          .order('start_date', { ascending: true });
        
        if (personalError) throw personalError;

        // Fetch hosted events (business events)
        const { data: hostedEvents, error: hostedError } = await supabase
          .from('hosted_events')
          .select('*')
          .eq('status', 'published')
          .order('start_date', { ascending: true });

        if (hostedError) throw hostedError;

        // Combine both types of events
        const allEvents = [
          ...(personalEvents || []),
          ...(hostedEvents || [])
        ];

        const patched = await ensurePreciseLocation(allEvents || []);
        setEvents(patched);
      } catch (e) {
        console.error('Initial events fetch error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user?.id]);

  // Follow/Unfollow user with request system
  const toggleFollow = async (profileUserId: string, currentStatus: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to follow users.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (currentStatus === 'accepted' || currentStatus === 'pending') {
        // Unfollow or cancel request
        const { error } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', profileUserId);

        if (error) throw error;

        toast({
          title: currentStatus === 'pending' ? "Request Cancelled" : "Unfollowed",
          description: currentStatus === 'pending' 
            ? "Follow request has been cancelled." 
            : "You are no longer following this user.",
        });

        setProfiles(profiles.map(profile => 
          profile.user_id === profileUserId 
            ? { ...profile, isFollowing: false, followStatus: 'none' }
            : profile
        ));
      } else {
        // Send follow request
        const { error } = await supabase
          .from('user_follows')
          .insert({
            follower_id: user.id,
            following_id: profileUserId,
          });

        if (error) throw error;

        toast({
          title: "Request Sent",
          description: "Your follow request has been sent!",
        });

        setProfiles(profiles.map(profile => 
          profile.user_id === profileUserId 
            ? { ...profile, isFollowing: false, followStatus: 'pending' }
            : profile
        ));
      }
    } catch (error) {
      console.error('Follow error:', error);
      toast({
        title: "Error",
        description: "Failed to update follow status. Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-background">
        
        <div className="p-4 text-center py-12">
          <p className="text-muted-foreground">Please log in to search for events and people.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/auth">Log In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-background">

      <div className="p-4 space-y-6">
        {/* Search header */}
        <div className="sticky top-0 z-10 -mx-4 bg-background/95 backdrop-blur border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                aria-label="Search"
                className="pl-9 rounded-xl"
              />
            </div>
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setFiltersOpen(true)}>
              Filters
            </Button>
          </div>
        </div>

        {/* Filters Drawer */}
        <Drawer open={filtersOpen} onOpenChange={setFiltersOpen}>
          <DrawerContent className="max-h-[80vh] overflow-y-auto sm:max-w-xl sm:mx-auto">
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
            </DrawerHeader>
            <div className="p-4 space-y-6">
              {/* Genre */}
              <div className="space-y-2">
                <Label>Genre</Label>
                <div className="flex flex-wrap gap-2">
                  {['all','music','food','sports','art','social','technology'].map((cat) => (
                    <Button
                      key={cat}
                      variant={selectedCategory === cat ? 'default' : 'outline'}
                      size="sm"
                      className="rounded-full"
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1).replace('_',' ')}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="space-y-2">
                <Label htmlFor="free-only">Price</Label>
                <div className="flex items-center justify-between rounded-lg border p-3 bg-card/80">
                  <div>
                    <p className="text-sm font-medium">Free only</p>
                    <p className="text-xs text-muted-foreground">Show events that are free to attend</p>
                  </div>
                  <Switch id="free-only" checked={freeOnly} onCheckedChange={(v) => setFreeOnly(!!v)} />
                </div>
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">Price range</span>
                    <span className="text-xs font-medium">${priceRange[0]} - ${priceRange[1]}+</span>
                  </div>
                  <Slider
                    value={priceRange as unknown as number[]}
                    onValueChange={(v) => setPriceRange([v[0] ?? 0, v[1] ?? 200])}
                    min={0}
                    max={500}
                    step={5}
                    disabled={freeOnly}
                  />
                </div>
              </div>

              {/* Time */}
              <div className="space-y-2">
                <Label>Time</Label>
                <RadioGroup value={timeRange} onValueChange={(v) => setTimeRange(v as any)} className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'any', label: 'Any time' },
                    { id: 'today', label: 'Today' },
                    { id: 'weekend', label: 'This weekend' },
                    { id: 'week', label: 'Next 7 days' },
                    { id: '30days', label: 'Next 30 days' },
                  ].map(opt => (
                    <div key={opt.id} className="flex items-center space-x-2 rounded-lg border p-2">
                      <RadioGroupItem id={`time-${opt.id}`} value={opt.id} />
                      <Label htmlFor={`time-${opt.id}`} className="text-sm cursor-pointer">{opt.label}</Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              {/* Start time */}
              <div className="space-y-2">
                <Label htmlFor="start-time">Start time</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={startAfter}
                  onChange={(e) => setStartAfter(e.target.value)}
                  className="w-40"
                />
                <p className="text-xs text-muted-foreground">Only show events starting at or after this time.</p>
              </div>

              {/* Distance */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Distance</Label>
                  <span className="text-xs text-muted-foreground">{distanceKm > 0 ? `${distanceKm} km` : 'Off'}</span>
                </div>
                <Slider
                  value={[distanceKm]}
                  onValueChange={(v) => setDistanceKm(v[0] ?? 0)}
                  min={0}
                  max={50}
                  step={5}
                />
                <div className="flex justify-between items-center">
                  <p className="text-xs text-muted-foreground">Filter by distance from your location</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!navigator.geolocation) return;
                      navigator.geolocation.getCurrentPosition(
                        (pos) => setUserLocation([pos.coords.longitude, pos.coords.latitude]),
                        () => {/* ignore */}
                      );
                    }}
                  >
                    Use my location
                  </Button>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button onClick={() => setFiltersOpen(false)}>Apply</Button>
              </div>
            </div>
          </DrawerContent>
        </Drawer>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="events" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Events
            </TabsTrigger>
            <TabsTrigger value="people" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              People
            </TabsTrigger>
            <TabsTrigger value="hosts" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Hosts
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="events" className="space-y-4">
            {/* View Mode Toggle for Events */}
            <div className="flex justify-end">
              <div className="flex bg-muted rounded-lg p-1">
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="flex items-center gap-2"
                >
                  <List className="h-4 w-4" />
                  List
                </Button>
                <Button
                  variant={viewMode === 'map' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('map')}
                  className="flex items-center gap-2"
                >
                  <MapIcon className="h-4 w-4" />
                  Map
                </Button>
              </div>
            </div>

            {viewMode === 'map' ? (
              /* Map View */
              <div className="h-[500px] w-full">
                <EventMap
                  events={filteredEvents.filter(e => e.latitude && e.longitude).map(e => ({
                    ...e,
                    latitude: e.latitude!,
                    longitude: e.longitude!
                  }))}
                  onEventClick={(event) => {
                    // Handle event click - could open details modal or navigate
                    console.log('Event clicked:', event);
                  }}
                  className="h-full w-full"
                />
              </div>
            ) : loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Searching events...</p>
              </div>
            ) : events.length > 0 ? (
              <div className="space-y-3">
                {filteredEvents.map((event) => (
                  <Card key={event.id} className="cursor-pointer hover:bg-muted/50 transition-colors border border-primary/20">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <h3 className="font-semibold text-foreground text-lg">
                            {event.title}
                          </h3>
                          {event.category && (
                            <Badge variant="secondary" className="text-xs">
                              {event.category}
                            </Badge>
                          )}
                        </div>
                        
                        {event.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {event.description}
                          </p>
                        )}
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-primary" />
                            {formatDate(event.start_date)}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 text-primary" />
                            {event.location}
                          </div>
                          {event.max_capacity && (
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4 text-primary" />
                              {event.max_capacity} spots
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : searchQuery ? (
              <div className="text-center py-12">
                <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">No events found</h2>
                <p className="text-muted-foreground">
                  Try adjusting your search terms
                </p>
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Discover Events</h2>
                <p className="text-muted-foreground">
                  Search for events happening around you
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="people" className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Searching people...</p>
              </div>
            ) : profiles.length > 0 ? (
              <div className="space-y-3">
                {profiles.map((profile) => (
                  <Card key={profile.id} className="cursor-pointer hover:bg-muted/50 transition-colors border border-primary/20">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback>
                            {profile.display_name?.charAt(0).toUpperCase() || profile.email?.charAt(0).toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-foreground">
                            {profile.display_name || profile.email}
                          </h3>
                          {profile.location && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              {profile.location}
                            </div>
                          )}
                          {profile.bio && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {profile.bio}
                            </p>
                          )}
                          {profile.interests && profile.interests.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {profile.interests.slice(0, 3).map((interest, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {interest}
                                </Badge>
                              ))}
                              {profile.interests.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{profile.interests.length - 3} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                        {profile.user_id !== user.id && (
                          <Button
                            variant={profile.followStatus === 'accepted' ? "outline" : profile.followStatus === 'pending' ? "secondary" : "default"}
                            size="sm"
                            onClick={() => toggleFollow(profile.user_id, profile.followStatus || 'none')}
                            className="shrink-0"
                          >
                            {profile.followStatus === 'accepted' ? (
                              <>
                                <UserCheck className="h-4 w-4 mr-2" />
                                Following
                              </>
                            ) : profile.followStatus === 'pending' ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2" />
                                Requested
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-4 w-4 mr-2" />
                                Follow
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : searchQuery ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">No people found</h2>
                <p className="text-muted-foreground">
                  Try adjusting your search terms
                </p>
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Connect with People</h2>
                <p className="text-muted-foreground">
                  Search to find people with similar interests
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="hosts" className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Searching hosts...</p>
              </div>
            ) : hosts.length > 0 ? (
              <div className="space-y-3">
                {hosts.map((host) => (
                  <div key={host.id} className="flex items-center justify-between p-3 rounded-lg border bg-card/60">
                    <div className="min-w-0">
                      <h3 className="font-medium truncate">{host.organization_name}</h3>
                      <p className="text-xs text-muted-foreground truncate">{host.verification_status}</p>
                    </div>
                    {host.verification_status === 'verified' && (
                      <Badge variant="secondary" className="text-xs">Verified</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : searchQuery ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">No hosts found</h2>
                <p className="text-muted-foreground">Try adjusting your search terms</p>
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Discover Hosts</h2>
                <p className="text-muted-foreground">Search to find event hosts</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>


    </div>
  );
};

export default Search;
