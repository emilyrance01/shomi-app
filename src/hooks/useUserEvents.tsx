import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface UserEvent {
  id: string;
  event_id: string;
  status: 'going' | 'liked' | 'interested' | 'not_going';
  created_at: string;
}

export function useUserEvents() {
  const [userEvents, setUserEvents] = useState<UserEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchUserEvents();
    } else {
      setUserEvents([]);
    }
  }, [user]);

  const fetchUserEvents = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_events')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setUserEvents((data || []) as UserEvent[]);
    } catch (error) {
      console.error('Error fetching user events:', error);
    } finally {
      setLoading(false);
    }
  };

  const addUserEvent = async (eventId: string, status: 'going' | 'liked' | 'interested' = 'going') => {
    if (!user) return { error: new Error('User not authenticated') };

    try {
      const { data, error } = await supabase
        .from('user_events')
        .upsert({
          user_id: user.id,
          event_id: eventId,
          status
        })
        .select()
        .single();

      if (error) throw error;

      // Update local state
      setUserEvents(prev => {
        const filtered = prev.filter(e => e.event_id !== eventId);
        return [...filtered, data as UserEvent];
      });

      return { data, error: null };
    } catch (error) {
      console.error('Error adding user event:', error);
      return { data: null, error };
    }
  };

  const removeUserEvent = async (eventId: string) => {
    if (!user) return { error: new Error('User not authenticated') };

    try {
      const { error } = await supabase
        .from('user_events')
        .delete()
        .eq('user_id', user.id)
        .eq('event_id', eventId);

      if (error) throw error;

      // Update local state
      setUserEvents(prev => prev.filter(e => e.event_id !== eventId));

      return { error: null };
    } catch (error) {
      console.error('Error removing user event:', error);
      return { error };
    }
  };

  const isGoing = (eventId: string) => {
    return userEvents.some(event => event.event_id === eventId && event.status === 'going');
  };

  const isInterested = (eventId: string) => {
    return userEvents.some(event => event.event_id === eventId && event.status === 'interested');
  };

  const isLiked = (eventId: string) => {
    return userEvents.some(event => event.event_id === eventId && event.status === 'liked');
  };

  const getGoingEvents = () => {
    return userEvents.filter(event => event.status === 'going');
  };

  const getLikedEvents = () => {
    return userEvents.filter(event => event.status === 'liked');
  };

  return {
    userEvents,
    loading,
    addUserEvent,
    removeUserEvent,
    isGoing,
    isInterested,
    isLiked,
    getGoingEvents,
    getLikedEvents,
    refetch: fetchUserEvents
  };
}