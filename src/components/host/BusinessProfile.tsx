import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  MapPin, Globe, Instagram, Facebook, Mail, Phone, Calendar,
  Users, Camera, ExternalLink, Award, Clock, Menu, Settings,
  BarChart3, Ticket, Link as LinkIcon, X, Heart, Plus, Image,
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

interface BusinessProfileProps {
  host: any;
  onUpdate?: () => void;
}

const PRESET_GENRES: Record<string, string[]> = {
  venue: ['Live Music', 'DJ Sets', 'Comedy', 'Theatre', 'Private Hire', 'Food & Drink', 'Karaoke', 'Open Mic'],
  band: ['Rock', 'Pop', 'Jazz', 'Electronic', 'Hip Hop', 'R&B', 'Country', 'Classical', 'Indie', 'Metal'],
  team: ['Football', 'Basketball', 'Rugby', 'Cricket', 'Running', 'Fitness', 'Esports', 'Community'],
  host: ['Festivals', 'Conferences', 'Workshops', 'Networking', 'Charity', 'Markets', 'Exhibitions'],
};

export function BusinessProfile({ host, onUpdate }: BusinessProfileProps) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [orgName, setOrgName] = useState(host?.organization_name || '');
  const [description, setDescription] = useState(host?.description || '');
  const [businessAddress, setBusinessAddress] = useState(host?.business_address || '');
  const [websiteUrl, setWebsiteUrl] = useState(host?.website_url || '');
  const [businessEmail, setBusinessEmail] = useState(host?.business_email || '');
  const [businessPhone, setBusinessPhone] = useState(host?.business_phone || '');
  const [instagram, setInstagram] = useState(host?.social_media_handles?.instagram || '');
  const [facebook, setFacebook] = useState(host?.social_media_handles?.facebook || '');
  const [genres, setGenres] = useState<string[]>(host?.genres || []);

  const [stats, setStats] = useState({ totalEvents: 0, upcomingEvents: 0, totalAttendees: 0, followers: 0 });
  const [hostedEvents, setHostedEvents] = useState<any[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);

  const businessType = host?.business_type || 'venue';
  const presets = PRESET_GENRES[businessType] || PRESET_GENRES.venue;

  // Profile completeness
  const completeness = [
    !!description,
    !!businessAddress,
    !!logoUrl,
    !!websiteUrl || !!instagram || !!facebook,
    genres.length > 0,
    galleryImages.length > 0,
  ];
  const completenessPercent = Math.round((completeness.filter(Boolean).length / completeness.length) * 100);
  const isProfileIncomplete = completenessPercent < 100;

  useEffect(() => {
    if (host) {
      fetchStats();
      fetchEvents();
      fetchLogo();
      fetchGallery();
    }
  }, [host]);

  const fetchStats = async () => {
    try {
      const [eventsRes, upcomingRes, followersRes] = await Promise.all([
        supabase.from('hosted_events').select('*', { count: 'exact', head: true }).eq('host_id', host.id),
        supabase.from('hosted_events').select('*', { count: 'exact', head: true }).eq('host_id', host.id).gte('start_date', new Date().toISOString()),
        supabase.from('user_follow_hosts').select('*', { count: 'exact', head: true }).eq('host_id', host.id),
      ]);

      const { data: analytics } = await supabase
        .from('event_analytics')
        .select('registrations, hosted_event_id')
        .in('hosted_event_id', (await supabase.from('hosted_events').select('id').eq('host_id', host.id)).data?.map(e => e.id) || []);

      const totalAttendees = analytics?.reduce((sum, a) => sum + (a.registrations || 0), 0) || 0;

      setStats({
        totalEvents: eventsRes.count || 0,
        upcomingEvents: upcomingRes.count || 0,
        totalAttendees,
        followers: followersRes.count || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchEvents = async () => {
    try {
      const { data } = await supabase
        .from('hosted_events')
        .select('*')
        .eq('host_id', host.id)
        .order('start_date', { ascending: false })
        .limit(20);
      setHostedEvents(data || []);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  const fetchLogo = async () => {
    try {
      const { data } = await supabase
        .from('host_gallery')
        .select('image_url')
        .eq('host_id', host.id)
        .eq('image_type', 'logo')
        .limit(1)
        .maybeSingle();
      setLogoUrl(data?.image_url || null);
    } catch (e) {
      console.error('Error fetching logo:', e);
    }
  };

  const fetchGallery = async () => {
    try {
      const { data } = await supabase
        .from('host_gallery')
        .select('*')
        .eq('host_id', host.id)
        .neq('image_type', 'logo')
        .order('created_at', { ascending: false })
        .limit(20);
      setGalleryImages(data || []);
    } catch (e) {
      console.error('Error fetching gallery:', e);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !host) return;
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${host.user_id}/${host.id}-logo.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('Logos').upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('Logos').getPublicUrl(filePath);

      const { data: existing } = await supabase
        .from('host_gallery').select('id').eq('host_id', host.id).eq('image_type', 'logo').maybeSingle();

      if (existing) {
        await supabase.from('host_gallery').update({ image_url: urlData.publicUrl }).eq('id', existing.id);
      } else {
        await supabase.from('host_gallery').insert({ host_id: host.id, image_url: urlData.publicUrl, image_type: 'logo' });
      }

      setLogoUrl(urlData.publicUrl);
      toast({ title: 'Logo updated!' });
    } catch (error: any) {
      toast({ title: 'Error', description: 'Failed to upload logo', variant: 'destructive' });
    }
  };

  const handleGalleryUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !host) return;
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${host.user_id}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('Logos').upload(filePath, file, { upsert: false });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('Logos').getPublicUrl(filePath);

      const { data, error } = await supabase
        .from('host_gallery')
        .insert({ host_id: host.id, image_url: urlData.publicUrl, image_type: 'venue' })
        .select()
        .single();
      if (error) throw error;

      setGalleryImages(prev => [data, ...prev]);
      toast({ title: 'Photo added!' });
    } catch (error: any) {
      toast({ title: 'Error', description: 'Failed to upload photo', variant: 'destructive' });
    }
  };

  const handleDeleteGalleryImage = async (id: string) => {
    try {
      await supabase.from('host_gallery').delete().eq('id', id);
      setGalleryImages(prev => prev.filter(img => img.id !== id));
      toast({ title: 'Photo removed' });
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to delete photo', variant: 'destructive' });
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('hosts')
        .update({
          organization_name: orgName,
          description,
          business_address: businessAddress,
          website_url: websiteUrl,
          business_email: businessEmail,
          business_phone: businessPhone,
          social_media_handles: { instagram, facebook },
          genres,
        })
        .eq('id', host.id);
      if (error) throw error;

      toast({ title: 'Profile Updated' });
      setEditing(false);
      onUpdate?.();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setOrgName(host?.organization_name || '');
    setDescription(host?.description || '');
    setBusinessAddress(host?.business_address || '');
    setWebsiteUrl(host?.website_url || '');
    setBusinessEmail(host?.business_email || '');
    setBusinessPhone(host?.business_phone || '');
    setInstagram(host?.social_media_handles?.instagram || '');
    setFacebook(host?.social_media_handles?.facebook || '');
    setGenres(host?.genres || []);
    setEditing(false);
  };

  const upcomingEventsList = hostedEvents.filter(e => new Date(e.start_date) >= new Date());
  const pastEventsList = hostedEvents.filter(e => new Date(e.start_date) < new Date());

  const socialLink = (handle: string, platform: 'instagram' | 'facebook') => {
    if (!handle) return '#';
    const clean = handle.replace(/^@/, '');
    return platform === 'instagram' ? `https://instagram.com/${clean}` : `https://facebook.com/${clean}`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-12 w-12">
              <AvatarImage src={logoUrl || undefined} className="object-cover" />
              <AvatarFallback className="text-sm font-semibold bg-primary text-primary-foreground">
                {orgName?.substring(0, 2).toUpperCase() || 'BZ'}
              </AvatarFallback>
            </Avatar>
            {editing && (
              <label className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1 cursor-pointer hover:bg-primary/90">
                <Camera className="h-2.5 w-2.5" />
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
              </label>
            )}
          </div>
          {editing ? (
            <Input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Business name"
              className="text-lg font-semibold border-0 px-0 bg-transparent focus-visible:ring-0 w-48"
            />
          ) : (
            <div>
              <h1 className="text-lg font-semibold flex items-center gap-2">
                {orgName || 'Your Business'}
                {host?.verification_status === 'verified' && <Award className="h-4 w-4 text-primary" />}
              </h1>
              <span className="text-xs text-muted-foreground capitalize">{businessType}</span>
            </div>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon"><Menu className="h-5 w-5" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate('/host/dashboard/analytics')}>
              <BarChart3 className="mr-2 h-4 w-4" />Analytics
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/host/dashboard/venues')}>
              <MapPin className="mr-2 h-4 w-4" />Venues
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <Settings className="mr-2 h-4 w-4" />Settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        {/* Completeness nudge */}
        {isProfileIncomplete && !editing && (
          <div className="mb-4 p-3 rounded-xl border border-primary/20 bg-primary/5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Profile {completenessPercent}% complete</span>
              <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => setEditing(true)}>
                Complete it
              </Button>
            </div>
            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${completenessPercent}%` }} />
            </div>
          </div>
        )}

        {/* Stats Row */}
        <div className="flex items-center gap-6 mb-4">
          <div className="text-center">
            <div className="text-sm font-semibold">{stats.totalEvents}</div>
            <div className="text-xs text-muted-foreground">events</div>
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold">{stats.totalAttendees}</div>
            <div className="text-xs text-muted-foreground">attendees</div>
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold">{stats.followers}</div>
            <div className="text-xs text-muted-foreground">followers</div>
          </div>
        </div>

        {/* Location & badges */}
        {businessAddress && !editing && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
            <MapPin className="h-3 w-3" /><span>{businessAddress}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-3">
          {host?.verification_status === 'verified' && (
            <Badge variant="default" className="text-xs">✓ Verified</Badge>
          )}
          {host?.business_type && (
            <Badge variant="outline" className="text-xs capitalize">{host.business_type}</Badge>
          )}
        </div>

        {/* Bio */}
        {editing ? (
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell people about yourself..."
            rows={3}
            className="resize-none mb-4"
          />
        ) : (
          <div className="mb-4">
            {description ? (
              <p className="text-sm leading-relaxed text-left">{description}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No bio yet — tell people what you're about!</p>
            )}
          </div>
        )}

        {/* Contact info (view mode) — clickable */}
        {!editing && (
          <div className="flex flex-wrap gap-3 mb-4 text-sm">
            {websiteUrl && (
              <a href={websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                <Globe className="h-3 w-3" />Website<ExternalLink className="h-3 w-3" />
              </a>
            )}
            {businessEmail && (
              <a href={`mailto:${businessEmail}`} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <Mail className="h-3 w-3" />{businessEmail}
              </a>
            )}
            {businessPhone && (
              <a href={`tel:${businessPhone}`} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <Phone className="h-3 w-3" />{businessPhone}
              </a>
            )}
            {instagram && (
              <a href={socialLink(instagram, 'instagram')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <Instagram className="h-3 w-3" />@{instagram.replace(/^@/, '')}
              </a>
            )}
            {facebook && (
              <a href={socialLink(facebook, 'facebook')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <Facebook className="h-3 w-3" />{facebook}
              </a>
            )}
          </div>
        )}

        {/* Edit contact fields */}
        {editing && (
          <div className="space-y-3 mb-4">
            <AddressAutocomplete
              value={businessAddress}
              onChange={(address) => setBusinessAddress(address)}
              placeholder="Business address"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} placeholder="Email" type="email" />
              <Input value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} placeholder="Phone" type="tel" />
            </div>
            <Input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="Website URL" type="url" />
            <div className="grid grid-cols-2 gap-3">
              <Input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@instagram" />
              <Input value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="Facebook page" />
            </div>
          </div>
        )}

        {/* Genre / Category chips */}
        <div className="flex flex-wrap gap-2 mb-4">
          {genres.map(genre => (
            <Badge
              key={genre}
              variant="outline"
              className={editing ? "cursor-pointer hover:bg-destructive/10" : ""}
              onClick={editing ? () => setGenres(genres.filter(g => g !== genre)) : undefined}
            >
              {genre}
              {editing && <X className="h-3 w-3 ml-1" />}
            </Badge>
          ))}
        </div>
        {editing && (
          <div className="mb-4">
            <p className="text-xs text-muted-foreground mb-2">Tap to add:</p>
            <div className="flex flex-wrap gap-1.5">
              {presets.filter(p => !genres.includes(p)).map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGenres([...genres, preset])}
                  className="text-xs px-2.5 py-1 rounded-full border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 mb-6">
          {editing ? (
            <>
              <Button size="sm" className="flex-1 h-8 text-sm font-semibold" onClick={handleSave} disabled={loading}>
                Save changes
              </Button>
              <Button variant="outline" size="sm" className="flex-1 h-8 text-sm font-semibold" onClick={handleCancel}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" className="flex-1 h-8 text-sm font-semibold" onClick={() => setEditing(true)}>
                Edit profile
              </Button>
              <Button variant="outline" size="sm" className="flex-1 h-8 text-sm font-semibold" onClick={() => navigate('/host/dashboard/events/new')}>
                <Calendar className="h-3 w-3 mr-1" />New Event
              </Button>
            </>
          )}
        </div>

        {/* Gallery — edge-to-edge horizontal scroll */}
        <div className="py-4 -mx-4">
          <div className="flex gap-2 overflow-x-auto px-4 pb-2 scrollbar-none" style={{ WebkitOverflowScrolling: 'touch' }}>
            {/* Upload button */}
            <label className="flex-shrink-0 w-28 h-28 rounded-xl border-2 border-dashed border-muted-foreground/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-primary/40 transition-colors">
              <Plus className="h-5 w-5 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">Add photo</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleGalleryUpload} />
            </label>
            {galleryImages.map((img) => (
              <div key={img.id} className="flex-shrink-0 w-28 h-28 rounded-xl bg-muted overflow-hidden relative group">
                <img src={img.image_url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover" />
                {editing && (
                  <button
                    onClick={() => handleDeleteGalleryImage(img.id)}
                    className="absolute top-1 right-1 bg-background/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
            {galleryImages.length === 0 && (
              <div className="flex-shrink-0 flex items-center px-4">
                <p className="text-xs text-muted-foreground">Showcase your space, act, or team</p>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Events */}
        {upcomingEventsList.length > 0 && (
          <div className="py-4">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Calendar className="h-5 w-5" />Upcoming Events
            </h3>
            <div className="space-y-3">
              {upcomingEventsList.map((event) => (
                <EventRow key={event.id} event={event} navigate={navigate} />
              ))}
            </div>
          </div>
        )}

        {/* Empty state — no events at all */}
        {hostedEvents.length === 0 && (
          <div className="py-8 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="font-semibold mb-1">No events yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create your first event and start building your audience.</p>
            <Button onClick={() => navigate('/host/dashboard/events/new')}>
              <Plus className="h-4 w-4 mr-2" />Create Event
            </Button>
          </div>
        )}

        {/* Event History */}
        {pastEventsList.length > 0 && (
          <div className="py-4">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5" />Event History
            </h3>
            <div className="space-y-3">
              {pastEventsList.map((event) => (
                <EventRow key={event.id} event={event} navigate={navigate} isPast />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Reusable event row
function EventRow({ event, navigate, isPast }: { event: any; navigate: any; isPast?: boolean }) {
  return (
    <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => navigate(`/event/${event.event_id}`)}>
      <CardContent className="p-3 flex items-center gap-3">
        <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
          {event.image_url ? (
            <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Calendar className="h-5 w-5 text-muted-foreground/40" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm truncate">{event.title}</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {new Date(event.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
          {event.location && (
            <div className="flex items-center text-xs text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
              <span className="truncate">{event.location}</span>
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {isPast && <Badge variant="secondary" className="text-[10px]">Completed</Badge>}
          {event.max_capacity && (
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Users className="h-3 w-3" />{event.max_capacity}
            </span>
          )}
          {event.ticket_price != null && event.ticket_price > 0 ? (
            <Badge variant="outline" className="text-[10px]">
              <Ticket className="h-3 w-3 mr-0.5" />{event.currency || 'USD'} {event.ticket_price}
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-[10px]">Free</Badge>
          )}
          {event.external_ticket_url && (
            <a
              href={event.external_ticket_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-primary flex items-center gap-0.5 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              <LinkIcon className="h-3 w-3" />Tickets
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
