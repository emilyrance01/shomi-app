import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export interface NotificationData {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'event_reminder' | 'social_activity' | 'event_invitation' | 'friend_request' | 'message' | 'event_update' | 'system';
  read: boolean;
  action_url?: string;
  created_at: string;
  metadata?: {
    event_id?: string;
    user_id?: string;
    group_id?: string;
    [key: string]: any;
  };
}

export const useNotificationManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Create notification
  const createNotification = useCallback(async (
    targetUserId: string,
    title: string,
    message: string,
    type: NotificationData['type'],
    actionUrl?: string,
    metadata?: any
  ) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: targetUserId,
          title,
          message,
          type,
          action_url: actionUrl,
          metadata
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  }, []);

  // Event reminder notifications
  const createEventReminder = useCallback(async (eventId: string, eventTitle: string, eventDate: string) => {
    if (!user) return;

    await createNotification(
      user.id,
      'Event Reminder',
      `${eventTitle} is starting soon!`,
      'event_reminder',
      `/event/${eventId}`,
      { event_id: eventId, event_date: eventDate }
    );
  }, [user, createNotification]);

  // Social activity notifications
  const createFollowNotification = useCallback(async (targetUserId: string, followerName: string) => {
    await createNotification(
      targetUserId,
      'New Follower',
      `${followerName} started following you`,
      'social_activity',
      `/profile/${user?.id}`,
      { follower_id: user?.id }
    );
  }, [user, createNotification]);

  const createEventInviteNotification = useCallback(async (
    targetUserId: string,
    eventTitle: string,
    inviterName: string,
    eventId: string
  ) => {
    await createNotification(
      targetUserId,
      'Event Invitation',
      `${inviterName} invited you to ${eventTitle}`,
      'event_invitation',
      `/event/${eventId}`,
      { event_id: eventId, inviter_id: user?.id }
    );
  }, [user, createNotification]);

  const createMessageNotification = useCallback(async (
    targetUserId: string,
    senderName: string,
    messagePreview: string
  ) => {
    await createNotification(
      targetUserId,
      'New Message',
      `${senderName}: ${messagePreview.substring(0, 50)}${messagePreview.length > 50 ? '...' : ''}`,
      'message',
      '/messages',
      { sender_id: user?.id }
    );
  }, [user, createNotification]);

  const createEventUpdateNotification = useCallback(async (
    attendeeIds: string[],
    eventTitle: string,
    updateMessage: string,
    eventId: string
  ) => {
    for (const attendeeId of attendeeIds) {
      await createNotification(
        attendeeId,
        'Event Update',
        `${eventTitle}: ${updateMessage}`,
        'event_update',
        `/event/${eventId}`,
        { event_id: eventId }
      );
    }
  }, [createNotification]);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      setNotifications((data || []) as NotificationData[]);
      setUnreadCount(data?.filter(n => !n.read).length || 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast({
        title: "Error",
        description: "Failed to fetch notifications",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  // Mark as read
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) throw error;

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }, [user]);

  // Show toast for important notifications
  const showNotificationToast = useCallback((notification: NotificationData) => {
    if (notification.type === 'event_reminder' || notification.type === 'event_invitation') {
      toast({
        title: notification.title,
        description: notification.message,
      });
    }
  }, [toast]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    const channel = supabase
      .channel('user-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const newNotification = payload.new as NotificationData;
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);
          showNotificationToast(newNotification);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        () => fetchNotifications()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchNotifications, showNotificationToast]);

  // Group notifications by type for better organization
  const groupedNotifications = notifications.reduce((acc, notification) => {
    const type = notification.type;
    if (!acc[type]) acc[type] = [];
    acc[type].push(notification);
    return acc;
  }, {} as Record<string, NotificationData[]>);

  const getNotificationIcon = (type: NotificationData['type']) => {
    switch (type) {
      case 'event_reminder': return '⏰';
      case 'event_invitation': return '🎪';
      case 'friend_request': return '👋';
      case 'social_activity': return '❤️';
      case 'message': return '💬';
      case 'event_update': return '📅';
      default: return '🔔';
    }
  };

  const getTimeAgo = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  };

  return {
    notifications,
    groupedNotifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    fetchNotifications,
    createEventReminder,
    createFollowNotification,
    createEventInviteNotification,
    createMessageNotification,
    createEventUpdateNotification,
    getNotificationIcon,
    getTimeAgo
  };
};