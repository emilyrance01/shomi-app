import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function useHostFollowers(hostId?: string) {
  const [followers, setFollowers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hostId) {
      fetchFollowers();
    }
  }, [hostId]);

  const fetchFollowers = async () => {
    if (!hostId) return;
    
    setLoading(true);
    try {
      // Get followers (users who follow this host)
      const { data: followData, error: followError } = await supabase
        .from('user_follow_hosts')
        .select('user_id, created_at')
        .eq('host_id', hostId);

      if (followError) throw followError;

      // Get profiles for followers
      if (followData && followData.length > 0) {
        const followerIds = followData.map(f => f.user_id);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio')
          .in('user_id', followerIds);

        if (profileError) throw profileError;

        // Combine the data
        const followersWithProfiles = followData.map(follow => ({
          ...follow,
          profile: profileData?.find(p => p.user_id === follow.user_id)
        }));
        
        setFollowers(followersWithProfiles);
      } else {
        setFollowers([]);
      }
    } catch (error) {
      console.error('Error fetching host followers:', error);
      setFollowers([]);
    } finally {
      setLoading(false);
    }
  };

  return { followers, loading, refetch: fetchFollowers };
}