import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { sampleEvents } from '@/data/sampleEvents';
import { EventDetails } from '@/components/EventDetails';
import { useAuth } from '@/hooks/useAuth';
import { useUserEvents } from '@/hooks/useUserEvents';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useHostAuth } from '@/hooks/useHostAuth';
import { getEventImageOverride } from '@/lib/imageOverrides';
import { EditEventDetailsModal } from '@/components/EditEventDetailsModal';

const setOrUpdateMeta = (name: string, content: string) => {
  let meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', name);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
};

const setOrUpdateLink = (rel: string, href: string, id?: string) => {
  let link = (id ? document.getElementById(id) : null) as HTMLLinkElement | null;
  if (!link) {
    link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (id) link.id = id;
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

const setOrUpdateJsonLd = (id: string, json: object) => {
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    document.head.appendChild(script);
  }
  script.text = JSON.stringify(json);
};

// Helper to format a date string for datetime-local input
const toLocalDatetimeString = (iso: string) => {
  try {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
};

export default function Event() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { host } = useHostAuth();
  const [isGoing, setIsGoing] = useState(false);
  const { addUserEvent } = useUserEvents();
  const [dbEvent, setDbEvent] = useState<any | null>(null);
  const [rawDbData, setRawDbData] = useState<any | null>(null);
  const [isCreator, setIsCreator] = useState(false);
  const [locationFixed, setLocationFixed] = useState(false);
  const [realAttendees, setRealAttendees] = useState<{id: string; name: string; avatar?: string}[]>([]);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const event = useMemo(() => sampleEvents.find(e => e.id === eventId) || dbEvent, [eventId, dbEvent]);

  // Fetch event details from DB
  useEffect(() => {
    if (event || !eventId) return;
    const fetchEvent = async () => {
      try {
        const { data } = await supabase
          .from('user_created_events')
          .select('*')
          .eq('event_id', eventId)
          .maybeSingle();
        if (data) {
          const d: any = data;
          setRawDbData(d);
          const dateStr = d.start_date ? format(new Date(d.start_date), 'EEE d MMM yyyy') : '';
          const timeStr = d.start_date ? format(new Date(d.start_date), 'h:mm a') : '';
          setDbEvent({
            id: d.event_id,
            title: d.title,
            description: d.description || '',
            date: dateStr,
            time: timeStr,
            location: d.location,
            category: d.category || 'music',
            attendees: [],
            maxAttendees: d.max_capacity || 500,
            image: getEventImageOverride(d.title, d.image_url ? d.image_url.replace(/\s*\(full:.*\)\s*$/, '').trim() : '/lovable-uploads/04abc4ec-7cde-4afd-ab52-792f7dd5668a.png'),
            host: { name: 'Event Host' },
            latitude: d.latitude ? Number(d.latitude) : undefined,
            longitude: d.longitude ? Number(d.longitude) : undefined,
          });
          setIsCreator(!!user && d.creator_id === user.id);
        }
      } catch (e) {
        console.error('Failed to load event', e);
      }
    };
    fetchEvent();
  }, [event, eventId]);

  // Fetch real attendees and check if current user is going
  useEffect(() => {
    if (!eventId) return;
    const fetchAttendees = async () => {
      try {
        const { data: attendees } = await supabase
          .from('event_attendees')
          .select('user_id, status')
          .eq('event_id', eventId)
          .eq('status', 'going');

        if (attendees && attendees.length > 0) {
          if (user && attendees.some(a => a.user_id === user.id)) {
            setIsGoing(true);
          }

          const userIds = attendees.map(a => a.user_id);
          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, display_name, avatar_url')
            .in('user_id', userIds);

          const mapped = (profiles || []).map(p => ({
            id: p.user_id,
            name: p.display_name || 'Guest',
            avatar: p.avatar_url || undefined,
          }));
          setRealAttendees(mapped);
        }
      } catch (e) {
        console.error('Failed to load attendees', e);
      }
    };
    fetchAttendees();
  }, [eventId, user, isGoing]);

  // Auto-fix location for known event titles
  const normalize = (s?: string) => (s || '').toLowerCase().replace(/–|—|-/g, ' ').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  useEffect(() => {
    if (!event || locationFixed) return;
    const titleNorm = normalize(event.title);
    const overrides = [
      {
        match: (t: string) => [
          normalize('The ARRIVAL So Last Minute Tour – A Party Planning Committee Special'),
          normalize('The ARRIVAL So Last Minute Tour - A Party Planning Committee Special'),
        ].includes(t),
        address: '23/27 Hastings St, Scarborough WA 6019',
        category: undefined as string | undefined,
      },
      {
        match: (t: string) => t.includes('fremantle') || t.includes('dockers'),
        address: '333 Victoria Park Drive, Burswood WA 6100',
        category: 'sports' as string | undefined,
      },
    ];
    const ov = overrides.find(o => o.match(titleNorm));
    if (!ov) return;
    (async () => {
      try {
        const { data: geo, error } = await supabase.functions.invoke('geocode-address', { body: { address: ov.address } });
        if (!error && geo?.latitude && geo?.longitude) {
          const lat = Number(geo.latitude);
          const lon = Number(geo.longitude);
          setDbEvent((prev: any) => prev ? { ...prev, location: ov.address, latitude: lat, longitude: lon, category: ov.category || prev.category } : prev);
          if (isCreator && user && eventId) {
            await supabase.from('user_created_events')
              .update({ location: ov.address, latitude: lat, longitude: lon, category: ov.category })
              .eq('event_id', eventId)
              .eq('creator_id', user.id);
          }
          setLocationFixed(true);
        }
      } catch (e) {
        console.warn('Auto-location fix failed', e);
      }
    })();
  }, [event, isCreator, user?.id, eventId, locationFixed]);

  useEffect(() => {
    if (!event) return;
    const title = `${event.title} — ${event.location} | Shomi`;
    const description = `Experience ${event.title} at ${event.location} on ${event.date} • ${event.time}. Find details, attendees, and more on Shomi.`;
    document.title = title;
    setOrUpdateMeta('description', description);
    setOrUpdateLink('canonical', `${window.location.origin}/events/${event.id}`, 'canonical-link');

    setOrUpdateJsonLd('event-json-ld', {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: event.title,
      description: event.description,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: event.location,
        address: event.location
      },
      image: event.image ? [event.image] : undefined,
      organizer: {
        '@type': 'Organization',
        name: event.host?.name || 'Event Host'
      }
    });
  }, [event]);

  // Merge real attendees into the event object
  const eventWithAttendees = useMemo(() => {
    if (!event) return event;
    return {
      ...event,
      attendees: realAttendees.length > 0 ? realAttendees : event.attendees,
    };
  }, [event, realAttendees]);

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-background flex items-center justify-center p-8 text-center">
        <div>
          <h1 className="text-2xl font-semibold mb-2">Event not found</h1>
          <p className="text-muted-foreground mb-6">The event you are looking for may have been moved or removed.</p>
          <button onClick={() => navigate('/dashboard')} className="px-4 py-2 rounded-md bg-primary text-primary-foreground">Back to home</button>
        </div>
      </div>
    );
  }

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleEditSaved = (updated: Record<string, any>) => {
    // Refresh local state with updated values
    const dateStr = updated.start_date ? format(new Date(updated.start_date), 'EEE d MMM yyyy') : dbEvent?.date;
    const timeStr = updated.start_date ? format(new Date(updated.start_date), 'h:mm a') : dbEvent?.time;

    setDbEvent((prev: any) => prev ? {
      ...prev,
      title: updated.title || prev.title,
      description: updated.description || prev.description,
      location: updated.location || prev.location,
      date: dateStr,
      time: timeStr,
      category: updated.category || prev.category,
      image: updated.image_url || prev.image,
      maxAttendees: updated.max_capacity || prev.maxAttendees,
      latitude: updated.latitude ?? prev.latitude,
      longitude: updated.longitude ?? prev.longitude,
    } : prev);

    setRawDbData((prev: any) => prev ? {
      ...prev,
      title: updated.title,
      description: updated.description,
      location: updated.location,
      start_date: updated.start_date,
      end_date: updated.end_date,
      category: updated.category,
      image_url: updated.image_url,
      max_capacity: updated.max_capacity,
      ticket_price: updated.ticket_price,
      external_ticket_url: updated.external_ticket_url,
      latitude: updated.latitude,
      longitude: updated.longitude,
    } : prev);
  };

  // Build edit modal initial data from raw DB data
  const editInitialData = rawDbData ? {
    title: rawDbData.title || '',
    description: rawDbData.description || '',
    location: rawDbData.location || '',
    startDate: rawDbData.start_date ? toLocalDatetimeString(rawDbData.start_date) : '',
    endDate: rawDbData.end_date ? toLocalDatetimeString(rawDbData.end_date) : '',
    category: rawDbData.category || '',
    imageUrl: rawDbData.image_url || '',
    maxCapacity: rawDbData.max_capacity,
    ticketPrice: rawDbData.ticket_price ? Number(rawDbData.ticket_price) : null,
    externalTicketUrl: rawDbData.external_ticket_url || '',
  } : null;

  return (
    <>
      <EventDetails
        event={eventWithAttendees}
        isGoing={isGoing}
        onBack={handleBack}
        onJoinEvent={async () => {
          if (!user) {
            navigate('/auth');
            return;
          }
          try {
            await addUserEvent(event.id, 'going');
            await supabase
              .from('event_attendees')
              .upsert({
                event_id: event.id,
                user_id: user.id,
                status: 'going',
              }, { onConflict: 'event_id,user_id' });
          } catch (e) {
            console.error('Failed to RSVP', e);
          }
          setIsGoing(true);
        }}
        onCreateGroup={() => navigate('/messages')}
        isCreator={isCreator}
        onUpdateImage={isCreator ? () => setEditModalOpen(true) : undefined}
      />

      {isCreator && editInitialData && user && eventId && (
        <EditEventDetailsModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          eventId={eventId}
          userId={user.id}
          initialData={editInitialData}
          onSaved={handleEditSaved}
        />
      )}
    </>
  );
}
