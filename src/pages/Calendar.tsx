import { useEffect, useState, useMemo } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, parseISO, isAfter } from 'date-fns';
import { ChevronLeft, ChevronRight, MapPin, Clock, Mail, Check, X, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import NotificationsPanel from '@/components/NotificationsPanel';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface CalendarEvent {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  location: string;
  category: string;
  image_url?: string;
}

interface Invitation {
  id: string;
  event_id: string;
  invited_by_user_id: string;
  status: string;
  created_at: string;
  event?: {
    title: string;
    start_date: string;
    end_date: string;
    location: string;
    category: string;
    image_url?: string;
  };
  inviter?: {
    display_name: string;
    avatar_url: string | null;
  };
}

export default function Calendar() {
  const { user } = useAuth();
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  useEffect(() => {
    document.title = "Calendar - Shomi";
  }, []);

  const fetchInvitations = async () => {
    if (!user) return;
    
    const { data: invites } = await supabase
      .from('event_invitations')
      .select('*')
      .eq('invited_user_id', user.id)
      .eq('status', 'pending');

    if (!invites || invites.length === 0) {
      setInvitations([]);
      return;
    }

    const eventIds = invites.map(i => i.event_id);
    const inviterIds = [...new Set(invites.map(i => i.invited_by_user_id))];

    const [{ data: eventDetails }, { data: inviterProfiles }] = await Promise.all([
      supabase.from('user_created_events').select('event_id, title, start_date, end_date, location, category, image_url').in('event_id', eventIds),
      supabase.from('profiles').select('user_id, display_name, avatar_url').in('user_id', inviterIds)
    ]);

    const eventMap = new Map((eventDetails || []).map(e => [e.event_id, e]));
    const profileMap = new Map((inviterProfiles || []).map(p => [p.user_id, p]));

    const enriched: Invitation[] = invites.map(inv => ({
      ...inv,
      event: eventMap.get(inv.event_id) ? {
        title: eventMap.get(inv.event_id)!.title,
        start_date: eventMap.get(inv.event_id)!.start_date,
        end_date: eventMap.get(inv.event_id)!.end_date,
        location: eventMap.get(inv.event_id)!.location,
        category: eventMap.get(inv.event_id)!.category || 'event',
        image_url: eventMap.get(inv.event_id)!.image_url || undefined,
      } : undefined,
      inviter: profileMap.get(inv.invited_by_user_id) ? {
        display_name: profileMap.get(inv.invited_by_user_id)!.display_name || 'Someone',
        avatar_url: profileMap.get(inv.invited_by_user_id)!.avatar_url,
      } : undefined,
    }));

    setInvitations(enriched);
  };

  useEffect(() => {
    const fetchEvents = async () => {
      if (!user) return;
      
      try {
        const { data: userEvents } = await supabase
          .from('user_events')
          .select('event_id')
          .eq('user_id', user.id);

        const eventIds = userEvents?.map(e => e.event_id) || [];

        const { data: hostedEvents } = await supabase
          .from('hosted_events')
          .select('*')
          .in('event_id', eventIds);

        const { data: createdEvents } = await supabase
          .from('user_created_events')
          .select('*')
          .eq('creator_id', user.id);

        const allEvents = [
          ...(hostedEvents || []).map(e => ({
            id: e.event_id,
            title: e.title,
            start_date: e.start_date,
            end_date: e.end_date,
            location: e.location || '',
            category: e.category || 'event',
            image_url: e.image_url
          })),
          ...(createdEvents || []).map(e => ({
            id: e.event_id,
            title: e.title,
            start_date: e.start_date,
            end_date: e.end_date,
            location: e.location,
            category: e.category || 'personal',
            image_url: e.image_url
          }))
        ];

        setEvents(allEvents);
      } catch (error) {
        console.error('Error fetching calendar events:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
    fetchInvitations();
  }, [user]);

  const handleRSVP = async (invitation: Invitation, response: 'accepted' | 'declined') => {
    setRespondingTo(invitation.id);
    try {
      const { error } = await supabase
        .from('event_invitations')
        .update({ status: response })
        .eq('id', invitation.id);

      if (error) throw error;

      if (response === 'accepted') {
        await supabase.from('event_attendees').insert({
          event_id: invitation.event_id,
          user_id: user!.id,
          status: 'going'
        });

        await supabase.from('user_events').upsert({
          event_id: invitation.event_id,
          user_id: user!.id,
          status: 'going'
        });

        toast({ title: 'Invitation accepted', description: 'Event added to your calendar!' });
      } else {
        toast({ title: 'Invitation declined' });
      }

      setInvitations(prev => prev.filter(i => i.id !== invitation.id));
    } catch (error) {
      console.error('Error responding to invitation:', error);
      toast({ title: 'Error', description: 'Failed to respond to invitation', variant: 'destructive' });
    } finally {
      setRespondingTo(null);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startPadding = monthStart.getDay();
  const paddedDays = [
    ...Array(startPadding).fill(null),
    ...monthDays
  ];

  const eventsOnDate = useMemo(() => {
    if (!selectedDate) return [];
    return events.filter(event => {
      const eventDate = parseISO(event.start_date);
      return isSameDay(eventDate, selectedDate);
    });
  }, [selectedDate, events]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter(e => isAfter(parseISO(e.start_date), now))
      .sort((a, b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime());
  }, [events]);

  const sortedInvitations = useMemo(() => {
    return [...invitations].sort((a, b) => {
      const aDate = a.event?.start_date ? parseISO(a.event.start_date).getTime() : 0;
      const bDate = b.event?.start_date ? parseISO(b.event.start_date).getTime() : 0;
      return aDate - bDate;
    });
  }, [invitations]);

  const getEventsForDay = (date: Date) => {
    return events.filter(event => {
      const eventDate = parseISO(event.start_date);
      return isSameDay(eventDate, date);
    });
  };

  const handleDateClick = (day: Date) => {
    setSelectedDate(day);
    const dayEvents = getEventsForDay(day);
    if (dayEvents.length > 0) {
      setPopupOpen(true);
    }
  };

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Calendar</h1>
            <p className="text-xs text-muted-foreground">Your events & plans</p>
          </div>
          <NotificationsPanel />
        </div>
      </header>

      {/* Calendar Controls */}
      <div className="px-4 py-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-semibold">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Calendar Grid */}
      <div className="px-4">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
            <div key={i} className="text-center text-xs font-medium text-muted-foreground py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {paddedDays.map((day, index) => {
            if (!day) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const dayEvents = getEventsForDay(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const hasEvents = dayEvents.length > 0;

            return (
              <button
                key={day.toISOString()}
                onClick={() => handleDateClick(day)}
                className={cn(
                  "aspect-square rounded-lg flex flex-col items-center justify-center relative transition-colors",
                  isToday(day) && "ring-2 ring-primary ring-offset-1",
                  isSelected && "bg-primary text-primary-foreground",
                  !isSelected && !isSameMonth(day, currentMonth) && "text-muted-foreground/50",
                  !isSelected && "hover:bg-accent"
                )}
              >
                <span className="text-sm font-medium">{format(day, 'd')}</span>
                {hasEvents && (
                  <div className="flex gap-0.5 mt-0.5">
                    {dayEvents.slice(0, 3).map((_, i) => (
                      <div
                        key={i}
                        className={cn(
                          "w-1 h-1 rounded-full",
                          isSelected ? "bg-primary-foreground" : "bg-primary"
                        )}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Events Popup */}
      <Dialog open={popupOpen} onOpenChange={setPopupOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">
              {selectedDate ? format(selectedDate, 'EEEE, MMMM d') : ''}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {eventsOnDate.map(event => (
              <Link key={event.id} to={`/event/${event.id}`} onClick={() => setPopupOpen(false)}>
                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors">
                  {event.image_url && (
                    <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                      <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{event.title}</h4>
                    <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                      <Clock className="h-3 w-3 mr-1 flex-shrink-0" />
                      {format(parseISO(event.start_date), 'h:mm a')}
                    </div>
                    {event.location && (
                      <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                        <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Upcoming Events - Horizontal Scroll */}
      <section className="mt-6 px-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Upcoming Events</h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : upcomingEvents.length === 0 ? (
          <div className="text-center py-6">
            <CalendarDays className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No upcoming events</p>
            <Button variant="outline" size="sm" className="mt-3" asChild>
              <Link to="/search">Discover Events</Link>
            </Button>
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-none -mx-4 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>
            {upcomingEvents.map(event => (
              <Link key={event.id} to={`/event/${event.id}`} className="flex-shrink-0 w-56 group">
                <div className="relative rounded-xl overflow-hidden bg-muted aspect-[3/2]">
                  {event.image_url ? (
                    <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <CalendarDays className="h-8 w-8 text-muted-foreground/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <p className="text-white/70 text-[10px] font-medium uppercase tracking-wide">
                      {format(parseISO(event.start_date), 'EEE, MMM d')}
                    </p>
                    <h4 className="text-white font-semibold text-sm leading-tight mt-0.5 line-clamp-1">{event.title}</h4>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Invites - Horizontal Scroll */}
      <section className="mt-6 px-4">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Invites {sortedInvitations.length > 0 && `(${sortedInvitations.length})`}
          </h3>
        </div>
        {sortedInvitations.length === 0 ? (
          <div className="text-center py-6">
            <Mail className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No pending invites</p>
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-none -mx-4 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>
            {sortedInvitations.map(invitation => (
              <div key={invitation.id} className="flex-shrink-0 w-64 rounded-xl border bg-card p-3">
                <div className="flex gap-3">
                  {invitation.event?.image_url && (
                    <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                      <img src={invitation.event.image_url} alt={invitation.event?.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-muted-foreground">
                      {invitation.inviter?.display_name || 'Someone'} invited you
                    </p>
                    <h4 className="font-medium text-sm line-clamp-1 mt-0.5">
                      {invitation.event?.title || 'Event'}
                    </h4>
                    {invitation.event?.start_date && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {format(parseISO(invitation.event.start_date), 'EEE, MMM d · h:mm a')}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    className="h-7 text-xs flex-1"
                    onClick={() => handleRSVP(invitation, 'accepted')}
                    disabled={respondingTo === invitation.id}
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs flex-1"
                    onClick={() => handleRSVP(invitation, 'declined')}
                    disabled={respondingTo === invitation.id}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
