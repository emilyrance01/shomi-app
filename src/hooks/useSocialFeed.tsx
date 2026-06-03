import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface SocialFeedItem {
  id: string;
  type: 'event_join' | 'event_create' | 'friend_follow' | 'event_review';
  user_id: string;
  user_name: string;
  user_avatar?: string;
  content: string;
  event_id?: string;
  event_title?: string;
  event_image?: string;
  target_user_name?: string;
  created_at: string;
  likes_count: number;
  comments_count: number;
  is_liked: boolean;
}

export function useSocialFeed() {
  const { user } = useAuth();
  const [feedItems, setFeedItems] = useState<SocialFeedItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSocialFeed = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get users that current user follows
      const { data: following } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');

      const followingIds = following?.map(f => f.following_id) || [];
      
      if (followingIds.length === 0) {
        setFeedItems([]);
        setLoading(false);
        return;
      }

      // Get recent user events (joined events)
      const { data: userEvents } = await supabase
        .from('user_events')
        .select(`
          id,
          user_id,
          event_id,
          status,
          created_at,
          profiles!inner(display_name, avatar_url),
          user_created_events(title, image_url)
        `)
        .in('user_id', followingIds)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // Last 7 days
        .order('created_at', { ascending: false })
        .limit(20);

      // Get recent follows
      const { data: recentFollows } = await supabase
        .from('user_follows')
        .select(`
          id,
          follower_id,
          following_id,
          created_at,
          follower_profile:profiles!follower_id(display_name, avatar_url),
          following_profile:profiles!following_id(display_name, avatar_url)
        `)
        .in('follower_id', followingIds)
        .eq('status', 'accepted')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      // Get recent reviews
      const { data: recentReviews } = await supabase
        .from('reviews')
        .select(`
          id,
          user_id,
          entity_id,
          entity_type,
          title,
          comment,
          rating,
          created_at,
          profiles!inner(display_name, avatar_url)
        `)
        .in('user_id', followingIds)
        .eq('entity_type', 'event')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(15);

      // Transform data into feed items
      const feedItems: SocialFeedItem[] = [];

      // Add user event activities
      userEvents?.forEach(item => {
        const profile = item.profiles as any;
        const event = item.user_created_events as any;
        
        feedItems.push({
          id: `event_${item.id}`,
          type: item.status === 'going' ? 'event_join' : 'event_join',
          user_id: item.user_id,
          user_name: profile?.display_name || 'User',
          user_avatar: profile?.avatar_url,
          content: item.status === 'going' ? 'is going to' : 'is interested in',
          event_id: item.event_id,
          event_title: event?.title,
          event_image: event?.image_url,
          created_at: item.created_at,
          likes_count: 0,
          comments_count: 0,
          is_liked: false
        });
      });

      // Add follow activities
      recentFollows?.forEach(item => {
        const followerProfile = item.follower_profile as any;
        const followingProfile = item.following_profile as any;
        
        feedItems.push({
          id: `follow_${item.id}`,
          type: 'friend_follow',
          user_id: item.follower_id,
          user_name: followerProfile?.display_name || 'User',
          user_avatar: followerProfile?.avatar_url,
          content: 'started following',
          target_user_name: followingProfile?.display_name || 'User',
          created_at: item.created_at,
          likes_count: 0,
          comments_count: 0,
          is_liked: false
        });
      });

      // Add review activities
      recentReviews?.forEach(item => {
        const profile = item.profiles as any;
        
        feedItems.push({
          id: `review_${item.id}`,
          type: 'event_review',
          user_id: item.user_id,
          user_name: profile?.display_name || 'User',
          user_avatar: profile?.avatar_url,
          content: `reviewed an event: "${item.comment || item.title}"`,
          event_id: item.entity_id,
          created_at: item.created_at,
          likes_count: 0,
          comments_count: 0,
          is_liked: false
        });
      });

      // Sort by created_at and set feed
      const sortedFeed = feedItems.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setFeedItems(sortedFeed);
    } catch (error) {
      console.error('Error fetching social feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const likeFeedItem = async (itemId: string) => {
    // For now, just update local state
    // In a real app, you'd have a likes table
    setFeedItems(prev => 
      prev.map(item => 
        item.id === itemId 
          ? { 
              ...item, 
              is_liked: !item.is_liked,
              likes_count: item.is_liked ? item.likes_count - 1 : item.likes_count + 1
            }
          : item
      )
    );
  };

  useEffect(() => {
    if (user) {
      fetchSocialFeed();
      
      // Set up real-time subscriptions for updates
      const userEventsChannel = supabase
        .channel('user_events_feed')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_events'
          },
          () => fetchSocialFeed()
        )
        .subscribe();

      const followsChannel = supabase
        .channel('follows_feed')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_follows'
          },
          () => fetchSocialFeed()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(userEventsChannel);
        supabase.removeChannel(followsChannel);
      };
    }
  }, [user]);

  return {
    feedItems,
    loading,
    fetchSocialFeed,
    likeFeedItem
  };
}