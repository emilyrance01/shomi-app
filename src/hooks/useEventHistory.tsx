import { useState, useEffect, useMemo } from 'react';
import { useUserEvents } from './useUserEvents';
import { sampleEvents } from '@/data/sampleEvents';
import { parseEventDate } from '@/lib/eventUtils';
import { isPast, isFuture, isToday } from 'date-fns';

export interface EventHistoryItem {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  image?: string;
  userStatus: 'going' | 'liked' | 'interested' | 'attended';
  isPastEvent: boolean;
  isFutureEvent: boolean;
  isTodayEvent: boolean;
  userEventData?: any;
  statusColor: string;
  eventDate: Date;
  attendees?: any[];
  maxAttendees?: number;
  price?: string;
  host?: any;
  latitude?: number;
  longitude?: number;
}

export function useEventHistory() {
  const { userEvents, isGoing, isInterested, isLiked } = useUserEvents();
  
  const eventHistory = useMemo((): EventHistoryItem[] => {
    const userEventIds = userEvents.map(ue => ue.event_id);
    const userEventsData = sampleEvents.filter(event => userEventIds.includes(event.id));

    return userEventsData.map(event => {
      const userEvent = userEvents.find(ue => ue.event_id === event.id);
      const eventDate = parseEventDate(event.date);
      
      let status: 'going' | 'liked' | 'interested' | 'attended';
      let statusColor: string;
      
      if (isPast(eventDate)) {
        status = 'attended';
        statusColor = 'default';
      } else if (isGoing(event.id)) {
        status = 'going';
        statusColor = 'default';
      } else if (isInterested(event.id)) {
        status = 'interested';
        statusColor = 'secondary';
      } else if (isLiked(event.id)) {
        status = 'liked';
        statusColor = 'outline';
      } else {
        status = (userEvent?.status as any) || 'liked';
        statusColor = 'outline';
      }

      return {
        ...event,
        userStatus: status,
        statusColor,
        eventDate,
        isPastEvent: isPast(eventDate),
        isTodayEvent: isToday(eventDate),
        isFutureEvent: isFuture(eventDate),
        userEventData: userEvent
      };
    });
  }, [userEvents, isGoing, isInterested, isLiked]);

  // Derived data
  const stats = useMemo(() => ({
    total: eventHistory.length,
    attended: eventHistory.filter(event => event.isPastEvent).length,
    upcoming: eventHistory.filter(event => event.isFutureEvent || event.isTodayEvent).length,
    saved: eventHistory.filter(event => event.userStatus === 'liked' || event.userStatus === 'interested').length
  }), [eventHistory]);

  const pastEvents = useMemo(() => 
    eventHistory.filter(event => event.isPastEvent)
  , [eventHistory]);

  const upcomingEvents = useMemo(() => 
    eventHistory.filter(event => event.isFutureEvent || event.isTodayEvent)
  , [eventHistory]);

  const savedEvents = useMemo(() => 
    eventHistory.filter(event => event.userStatus === 'liked' || event.userStatus === 'interested')
  , [eventHistory]);

  const goingEvents = useMemo(() => 
    eventHistory.filter(event => event.userStatus === 'going')
  , [eventHistory]);

  const interestedEvents = useMemo(() => 
    eventHistory.filter(event => event.userStatus === 'interested')
  , [eventHistory]);

  // Categories from user's events
  const userEventCategories = useMemo(() => 
    [...new Set(eventHistory.map(event => event.category))]
  , [eventHistory]);

  return {
    eventHistory,
    stats,
    pastEvents,
    upcomingEvents,
    savedEvents,
    goingEvents,
    interestedEvents,
    userEventCategories,
    loading: false, // Could be enhanced with actual loading states
    refetch: () => {
      // This would trigger a refetch if needed
      // For now, the data is reactive through the userEvents hook
    }
  };
}