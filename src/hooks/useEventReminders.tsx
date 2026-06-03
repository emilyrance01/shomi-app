import { useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNotificationManager } from '@/hooks/useNotificationManager';
import { supabase } from '@/integrations/supabase/client';
import { parseEventDate } from '@/lib/eventUtils';

export const useEventReminders = () => {
  const { user } = useAuth();
  const { createEventReminder } = useNotificationManager();

  // Check for upcoming events and create reminders
  const checkEventReminders = useCallback(async () => {
    if (!user) return;

    try {
      // Get user's events that they're attending
      const { data: userEvents, error: userEventsError } = await supabase
        .from('user_events')
        .select('event_id')
        .eq('user_id', user.id)
        .eq('status', 'going');

      if (userEventsError) throw userEventsError;

      // Get user's created events
      const { data: createdEvents, error: createdEventsError } = await supabase
        .from('user_created_events')
        .select('event_id, title, start_date')
        .eq('creator_id', user.id);

      if (createdEventsError) throw createdEventsError;

      const eventIds = [
        ...(userEvents?.map(e => e.event_id) || []),
        ...(createdEvents?.map(e => e.event_id) || [])
      ];

      // Check each event for reminder timing
      for (const eventId of eventIds) {
        await checkSingleEventReminder(eventId);
      }

      // Also check created events
      for (const event of createdEvents || []) {
        const eventDate = parseEventDate(event.start_date);
        const now = new Date();
        const timeDiff = eventDate.getTime() - now.getTime();
        const hoursUntilEvent = timeDiff / (1000 * 60 * 60);

        // Create reminder if event is 1 day away (24 hours)
        if (hoursUntilEvent <= 24 && hoursUntilEvent > 23) {
          await createEventReminder(event.event_id, event.title, event.start_date);
        }
        // Create reminder if event is 1 hour away
        else if (hoursUntilEvent <= 1 && hoursUntilEvent > 0.5) {
          await createEventReminder(event.event_id, event.title, event.start_date);
        }
      }
    } catch (error) {
      console.error('Error checking event reminders:', error);
    }
  }, [user, createEventReminder]);

  const checkSingleEventReminder = async (eventId: string) => {
    try {
      // First check user created events
      const { data: createdEvent } = await supabase
        .from('user_created_events')
        .select('title, start_date')
        .eq('event_id', eventId)
        .single();

      if (createdEvent) {
        const eventDate = parseEventDate(createdEvent.start_date);
        const now = new Date();
        const timeDiff = eventDate.getTime() - now.getTime();
        const hoursUntilEvent = timeDiff / (1000 * 60 * 60);

        // Create reminders at specific intervals
        if (shouldCreateReminder(hoursUntilEvent)) {
          await createEventReminder(eventId, createdEvent.title, createdEvent.start_date);
        }
      }
    } catch (error) {
      console.error('Error checking single event reminder:', error);
    }
  };

  const shouldCreateReminder = (hoursUntilEvent: number): boolean => {
    // Create reminders at:
    // - 1 week before (168 hours)
    // - 1 day before (24 hours)
    // - 1 hour before
    // - 15 minutes before (0.25 hours)
    
    const reminderThresholds = [168, 24, 1, 0.25];
    
    return reminderThresholds.some(threshold => 
      hoursUntilEvent <= threshold && hoursUntilEvent > (threshold - 0.5)
    );
  };

  // Set up periodic checking for event reminders
  useEffect(() => {
    if (!user) return;

    // Check immediately
    checkEventReminders();

    // Check every 15 minutes
    const interval = setInterval(checkEventReminders, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user, checkEventReminders]);

  return {
    checkEventReminders,
    checkSingleEventReminder
  };
};