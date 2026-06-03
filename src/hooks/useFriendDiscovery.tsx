import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface FriendSuggestion {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  interests: string[];
  mutual_friends_count: number;
  mutual_events_count: number;
  location?: string;
  is_following: boolean;
  compatibility_score: number;
}

export interface MutualConnection {
  friend_name: string;
  event_name?: string;
}

export function useFriendDiscovery() {
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<FriendSuggestion[]>([]);
  const [nearbyUsers, setNearbyUsers] = useState<FriendSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchFriendSuggestions = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get current user's interests and follows
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('interests')
        .eq('user_id', user.id)
        .single();

      const { data: currentFollows } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');

      const followingIds = currentFollows?.map(f => f.following_id) || [];

      // Get all profiles except current user and already following
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          display_name,
          avatar_url,
          bio,
          interests,
          location
        `)
        .neq('user_id', user.id)
        .not('user_id', 'in', `(${followingIds.join(',') || 'null'})`);

      if (error) throw error;

      // Calculate compatibility scores and mutual connections
      const userInterests = userProfile?.interests || [];
      const suggestionsWithScores = await Promise.all(
        (profiles || []).map(async (profile) => {
          // Calculate interest compatibility
          const commonInterests = profile.interests?.filter(interest => 
            userInterests.includes(interest)
          ) || [];
          const interestScore = commonInterests.length / Math.max(userInterests.length, 1);

          // Get mutual friends count
          const { count: mutualFriendsCount } = await supabase
            .from('user_follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', profile.user_id)
            .in('following_id', followingIds);

          // Get mutual events count
          const { data: userEvents } = await supabase
            .from('user_events')
            .select('event_id')
            .eq('user_id', user.id);

          const userEventIds = userEvents?.map(e => e.event_id) || [];
          
          let mutualEventsCount = 0;
          if (userEventIds.length > 0) {
            const { count } = await supabase
              .from('user_events')
              .select('*', { count: 'exact', head: true })
              .eq('user_id', profile.user_id)
              .in('event_id', userEventIds);
            mutualEventsCount = count || 0;
          }

          // Calculate overall compatibility score
          const mutualScore = (mutualFriendsCount || 0) * 0.3 + (mutualEventsCount || 0) * 0.2;
          const compatibilityScore = interestScore * 0.5 + mutualScore * 0.5;

          return {
            ...profile,
            mutual_friends_count: mutualFriendsCount || 0,
            mutual_events_count: mutualEventsCount || 0,
            is_following: false,
            compatibility_score: compatibilityScore
          } as FriendSuggestion;
        })
      );

      // Sort by compatibility score and take top suggestions
      const sortedSuggestions = suggestionsWithScores
        .sort((a, b) => b.compatibility_score - a.compatibility_score)
        .slice(0, 20);

      setSuggestions(sortedSuggestions);
    } catch (error) {
      console.error('Error fetching friend suggestions:', error);
      toast({
        title: "Error",
        description: "Failed to load friend suggestions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyUsers = async (latitude?: number, longitude?: number) => {
    if (!user || !latitude || !longitude) return;

    try {
      // For now, we'll simulate nearby users based on location string matching
      // In a real app, you'd use PostGIS or similar for geospatial queries
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('location')
        .eq('user_id', user.id)
        .single();

      if (userProfile?.location) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('*')
          .ilike('location', `%${userProfile.location.split(',')[0]}%`)
          .neq('user_id', user.id)
          .limit(10);

        const nearbyWithScores = (profiles || []).map(profile => ({
          ...profile,
          mutual_friends_count: 0,
          mutual_events_count: 0,
          is_following: false,
          compatibility_score: 0.5 // Base score for nearby users
        })) as FriendSuggestion[];

        setNearbyUsers(nearbyWithScores);
      }
    } catch (error) {
      console.error('Error fetching nearby users:', error);
    }
  };

  const followUser = async (userId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase
        .from('user_follows')
        .insert({
          follower_id: user.id,
          following_id: userId
        });

      if (error) throw error;

      // Update local state
      setSuggestions(prev => 
        prev.map(s => s.user_id === userId ? { ...s, is_following: true } : s)
      );
      setNearbyUsers(prev => 
        prev.map(s => s.user_id === userId ? { ...s, is_following: true } : s)
      );

      toast({
        title: "Request Sent",
        description: "Follow request sent!"
      });

      return { error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send follow request",
        variant: "destructive"
      });
      return { error };
    }
  };

  const unfollowUser = async (userId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', userId);

      if (error) throw error;

      // Update local state
      setSuggestions(prev => 
        prev.map(s => s.user_id === userId ? { ...s, is_following: false } : s)
      );
      setNearbyUsers(prev => 
        prev.map(s => s.user_id === userId ? { ...s, is_following: false } : s)
      );

      toast({
        title: "Success",
        description: "Unfollowed user"
      });

      return { error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to unfollow user",
        variant: "destructive"
      });
      return { error };
    }
  };

  useEffect(() => {
    if (user) {
      fetchFriendSuggestions();
    }
  }, [user]);

  return {
    suggestions,
    nearbyUsers,
    loading,
    fetchFriendSuggestions,
    fetchNearbyUsers,
    followUser,
    unfollowUser
  };
}