import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AnalyticsData {
  totalUsers: number;
  newUsersThisMonth: number;
  totalEvents: number;
  totalHosts: number;
  pendingApplications: number;
  approvedHosts: number;
  recentActivity: any[];
  userGrowth: { date: string; users: number }[];
  eventsByCategory: { category: string; count: number }[];
}

export const useAdminAnalytics = () => {
  const [data, setData] = useState<AnalyticsData>({
    totalUsers: 0,
    newUsersThisMonth: 0,
    totalEvents: 0,
    totalHosts: 0,
    pendingApplications: 0,
    approvedHosts: 0,
    recentActivity: [],
    userGrowth: [],
    eventsByCategory: []
  });
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Get total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get new users this month
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      const { count: newUsersThisMonth } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startOfMonth.toISOString());

      // Get total events (user created + hosted)
      const { count: userEvents } = await supabase
        .from('user_created_events')
        .select('*', { count: 'exact', head: true });
      
      const { count: hostedEvents } = await supabase
        .from('hosted_events')
        .select('*', { count: 'exact', head: true });

      // Get host applications
      const { count: pendingApplications } = await supabase
        .from('host_applications')
        .select('*', { count: 'exact', head: true })
        .eq('application_status', 'pending');

      const { count: approvedHosts } = await supabase
        .from('hosts')
        .select('*', { count: 'exact', head: true })
        .eq('verification_status', 'verified');

      // Get recent activity (recent applications)
      const { data: recentActivity } = await supabase
        .from('host_applications')
        .select('id, organisation_name, application_status, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      // Get user growth data (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: userGrowthData } = await supabase
        .from('profiles')
        .select('created_at')
        .gte('created_at', thirtyDaysAgo.toISOString());

      // Process user growth data
      const userGrowth = Array.from({ length: 30 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (29 - i));
        const dateStr = date.toISOString().split('T')[0];
        
        const usersOnDate = userGrowthData?.filter(user => 
          user.created_at.startsWith(dateStr)
        ).length || 0;
        
        return { date: dateStr, users: usersOnDate };
      });

      // Get events by category
      const { data: eventCategories } = await supabase
        .from('user_created_events')
        .select('category');

      const categoryMap = eventCategories?.reduce((acc, event) => {
        const category = event.category || 'Other';
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const eventsByCategory = Object.entries(categoryMap).map(([category, count]) => ({
        category,
        count
      }));

      setData({
        totalUsers: totalUsers || 0,
        newUsersThisMonth: newUsersThisMonth || 0,
        totalEvents: (userEvents || 0) + (hostedEvents || 0),
        totalHosts: approvedHosts || 0,
        pendingApplications: pendingApplications || 0,
        approvedHosts: approvedHosts || 0,
        recentActivity: recentActivity || [],
        userGrowth,
        eventsByCategory
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return { data, loading, refetch: fetchAnalytics };
};