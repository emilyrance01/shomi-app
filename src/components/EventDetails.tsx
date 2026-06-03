import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, MapPin, Users, Clock, Share2, MessageCircle, UserPlus, Copy, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Event } from './EventCard';
import { GoingWithSelector } from './GoingWithSelector';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface EventDetailsProps {
  event: Event;
  onBack: () => void;
  onJoinEvent: () => void;
  onCreateGroup: () => void;
  isGoing: boolean;
  isCreator?: boolean;
  onUpdateImage?: () => void;
}

export function EventDetails({ event, onBack, onJoinEvent, onCreateGroup, isGoing, isCreator, onUpdateImage }: EventDetailsProps) {
  const [showGoingWithSelector, setShowGoingWithSelector] = useState(false);
  const { toast } = useToast();
  const attendeeCount = event.attendees.length;
  const spotsLeft = event.maxAttendees - attendeeCount;
  const [mapImg, setMapImg] = useState<string | null>(null);

  useEffect(() => {
    const lat = (event as any).latitude;
    const lon = (event as any).longitude;
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      setMapImg(null);
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('get-mapbox-token');
        if (error || !data?.token) { setMapImg(null); return; }
        const token = data.token as string;
        // Choose pin color based on category if available
        const cat = (event as any).category || '';
        const colors: Record<string, string> = {
          music: 'e63946', sports: '2a9d8f', food: '457b9d', art: '8ecae6', social: 'e76f51', technology: 'f4a261', default: '3d5a80'
        };
        const pin = (colors[cat?.toLowerCase?.()] || colors.default).replace('#','');
        const w = 600, h = 300;
        const url = `https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+${pin}(${lon},${lat})/${lon},${lat},15,0/${w}x${h}@2x?access_token=${token}`;
        setMapImg(url);
      } catch {
        setMapImg(null);
      }
    })();
  }, [event]);

  // Date badge labels
  const [dayLabel, monthLabel] = (() => {
    const parts = (event.date || '').split(' ');
    const day = (parts[0] || '').replace(/\D/g, '');
    const month = (parts[1] || '').toUpperCase();
    return [day, month];
  })();

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(event.location);
      toast({ title: 'Address copied', description: event.location });
    } catch {
      toast({ title: 'Copy failed', description: 'Could not copy address', variant: 'destructive' });
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: event.title,
      text: `Join me at ${event.title}!`,
      url: window.location.href
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        toast({ title: 'Link copied', description: 'Event link copied to clipboard' });
      }
    } catch {
      // ignore
    }
  };

  const handleCopyInviteLink = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: 'Sign in required', description: 'Please sign in to create invite links', variant: 'destructive' });
        return;
      }

      // Check for existing invite link
      const { data: existing } = await supabase
        .from('event_invite_links')
        .select('token')
        .eq('event_id', event.id)
        .eq('created_by', user.id)
        .maybeSingle();

      let token = existing?.token;

      if (!token) {
        const { data: newLink, error } = await supabase
          .from('event_invite_links')
          .insert({ event_id: event.id, created_by: user.id })
          .select('token')
          .single();

        if (error) throw error;
        token = newLink.token;
      }

      const inviteUrl = `${window.location.origin}/invite/${token}`;
      
      if (navigator.share) {
        await navigator.share({
          title: `Join me at ${event.title}!`,
          text: `You're invited to ${event.title} on Shomi!`,
          url: inviteUrl,
        });
      } else {
        await navigator.clipboard.writeText(inviteUrl);
        toast({ title: 'Invite link copied! 🔗', description: 'Share this link with friends to invite them' });
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        toast({ title: 'Error', description: 'Could not create invite link', variant: 'destructive' });
      }
    }
  };

  const handleGoingWithSelect = (selectedUsers: any[]) => {
    setShowGoingWithSelector(false);
    onJoinEvent();
    toast({
      title: "You're going!",
      description: selectedUsers.length > 0 
        ? `You're joining with ${selectedUsers.map(u => u.name).join(', ')}`
        : "You've joined the event",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card/80 backdrop-blur-sm border-b border-border/30 p-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="hover:bg-background/80"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex space-x-2">
            {typeof (onUpdateImage) === 'function' && (
              <Button variant="outline" size="sm" className="rounded-full" onClick={onUpdateImage} aria-label="Edit event">
                Edit event
              </Button>
            )}
            <Button variant="ghost" size="icon" className="hover:bg-background/80" onClick={handleCopyInviteLink} aria-label="Invite friends">
              <Link2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="hover:bg-background/80" onClick={handleShare} aria-label="Share event">
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Hero image */}
        <section className="relative">
          <img
            src={event.image}
            alt={event.title}
            className="w-full h-56 sm:h-64 object-cover rounded-2xl"
            loading="lazy"
          />
          <div className="absolute inset-0 rounded-2xl ring-1 ring-border/50 pointer-events-none" />
        </section>

        {/* Title + date badge */}
        <section aria-label="Event header" className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center justify-center rounded-lg bg-primary text-primary-foreground w-14 h-14 leading-none">
              <span className="text-[10px] font-semibold tracking-wide">{monthLabel}</span>
              <span className="text-xl font-bold">{dayLabel}</span>
            </div>
            <h1 className="text-2xl font-bold">{event.title}</h1>
          </div>

          {/* Attendees row */}
          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="flex -space-x-2">
              {event.attendees.slice(0, 4).map((a) => (
                <Avatar key={a.id} className="h-6 w-6 ring-2 ring-background">
                  <AvatarImage src={a.avatar} alt={a.name} />
                  <AvatarFallback>{a.name.charAt(0)}</AvatarFallback>
                </Avatar>
              ))}
              {attendeeCount > 4 && (
                <div className="h-6 w-6 rounded-full bg-muted text-xs flex items-center justify-center ring-2 ring-background">
                  +{attendeeCount - 4}
                </div>
              )}
            </div>
            <span className="text-xs">• {attendeeCount} Attendees</span>
          </div>

          {/* Quick info row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {event.location}</span>
            <span className="hidden sm:inline">•</span>
            <span className="inline-flex items-center gap-2"><Calendar className="h-4 w-4" /> {event.date}</span>
            <span className="hidden sm:inline">•</span>
            <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4" /> {event.time}</span>
          </div>
        </section>

        {/* Description */}
        <section aria-label="Description">
          <Card className="border bg-card/80 backdrop-blur">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-sm text-muted-foreground leading-relaxed">{event.description}</p>
            </CardContent>
          </Card>
        </section>

        {/* Location */}
        <section aria-label="Location">
          <Card className="border bg-card/80 backdrop-blur">
            <CardContent className="py-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-muted">
                  <MapPin className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <p className="font-medium">{event.location}</p>
                  <p className="text-sm text-muted-foreground">{event.location}</p>
                </div>
              </div>
              <Button variant="outline" size="icon" onClick={handleCopyAddress} aria-label="Copy address">
                <Copy className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </section>

        {mapImg && (
          <section aria-label="Map preview">
            <Card className="border bg-card/80 backdrop-blur">
              <CardContent className="p-2">
                <img
                  src={mapImg}
                  alt={`Map of ${event.location}`}
                  className="w-full h-48 object-cover rounded-lg"
                  loading="lazy"
                />
              </CardContent>
            </Card>
          </section>
        )}

        {/* Attendees Section */}
        <Card className="border-0 shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary" />
              <span>Who's Going ({attendeeCount})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={event.host.avatar} alt={event.host.name} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {event.host.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{event.host.name}</p>
                  <p className="text-sm text-muted-foreground">Event Host</p>
                </div>
              </div>
              <Badge variant="outline" className="border-primary text-primary">
                Host
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {event.attendees.map((attendee) => (
                <div key={attendee.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/20 transition-colors">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={attendee.avatar} alt={attendee.name} />
                    <AvatarFallback className="bg-accent text-accent-foreground text-sm">
                      {attendee.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{attendee.name}</span>
                </div>
              ))}
            </div>

            {spotsLeft > 0 && (
              <div className="text-center p-4 bg-secondary/10 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  {spotsLeft} spots remaining
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Card className="border-0 shadow-card">
          <CardContent className="p-6 space-y-4">
            {!isGoing ? (
              <div className="space-y-3">
                <Button
                  onClick={onJoinEvent}
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90 hover:shadow-glow transition-all duration-300 hover:scale-[1.02]"
                  size="lg"
                  disabled={spotsLeft === 0}
                >
                  {spotsLeft > 0 ? 'Join Event' : 'Event Full'}
                </Button>
                
                <Button
                  onClick={() => setShowGoingWithSelector(true)}
                  variant="outline"
                  className="w-full border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                  size="lg"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Going With Friends
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                  size="lg"
                >
                  ✓ You're Going!
                </Button>
                
                <Separator />
                
                <Button
                  onClick={() => setShowGoingWithSelector(true)}
                  variant="outline"
                  className="w-full border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                  size="lg"
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Going With Friends
                </Button>
                
                <p className="text-xs text-center text-muted-foreground">
                  Connect with other attendees and plan together!
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Going With Selector Modal */}
      {showGoingWithSelector && (
        <GoingWithSelector
          eventId={event.id}
          eventTitle={event.title}
          isOpen={showGoingWithSelector}
          onClose={() => setShowGoingWithSelector(false)}
          onSuccess={() => {
            setShowGoingWithSelector(false);
            onJoinEvent();
          }}
        />
      )}
    </div>
  );
}