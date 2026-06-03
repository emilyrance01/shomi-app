// This hook now wraps the unified auth system and adds host-specific functionality
import { useAuth } from './useAuth';
import { useUnifiedAuth } from './useUnifiedAuth';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Host {
  id: string;
  user_id: string;
  organization_name: string;
  contact_person: string;
  business_email: string;
  business_phone?: string;
  business_address?: string;
  business_registration_number?: string;
  verification_status: string;
  subscription_plan: string;
  description?: string;
  website_url?: string;
  social_media_handles?: any;
  genres?: string[];
  venue_features?: string[];
  target_audience?: string[];
  price_range?: string;
  capacity?: number;
}

export interface HostApplicationData {
  organisation_name: string;
  contact_person: string;
  business_email: string;
  business_phone?: string;
  business_address?: string;
  business_registration_number?: string;
  business_type?: 'venue' | 'band' | 'host' | 'team';
  description?: string;
  website_url?: string;
}

export function useHostAuth() {
  const { user, session, loading: authLoading } = useAuth();
  const { refreshRoles } = useUnifiedAuth();
  const [host, setHost] = useState<Host | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchHostProfile(user.id);
    } else {
      setHost(null);
      setLoading(authLoading);
    }
  }, [user, authLoading]);

  const fetchHostProfile = async (userId: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('hosts')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching host profile:', error);
        setHost(null);
        setLoading(false);
        return;
      }

      setHost(data ?? null);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching host profile:', error);
      setHost(null);
      setLoading(false);
    }
  };

  const submitApplication = async (applicationData: HostApplicationData) => {
    try {
      const { error } = await supabase
        .from('host_applications')
        .insert({
          submitted_by: user?.id,
          organisation_name: applicationData.organisation_name,
          contact_person: applicationData.contact_person,
          business_email: applicationData.business_email,
          business_phone: applicationData.business_phone,
          business_address: applicationData.business_address,
          business_registration_number: applicationData.business_registration_number,
          business_type: applicationData.business_type as 'venue' | 'band' | 'host' | 'team',
          description: applicationData.description,
          website_url: applicationData.website_url
        });

      if (error) throw error;

      try {
        await supabase.functions.invoke('send-host-application-email', {
          body: applicationData
        });
      } catch (emailError) {
        console.error('Error sending application email:', emailError);
      }

      return { error: null };
    } catch (error: any) {
      console.error('Error submitting host application:', error);
      return { error };
    }
  };

  const createHostProfile = async (hostData: Partial<Host>) => {
    if (!user) return { error: new Error('No authenticated user') };

    const { error } = await supabase
      .from('hosts')
      .insert({
        user_id: user.id,
        organization_name: hostData.organization_name,
        contact_person: hostData.contact_person,
        business_email: hostData.business_email,
        business_phone: hostData.business_phone,
        business_address: hostData.business_address,
        business_registration_number: hostData.business_registration_number,
      });

    if (!error) {
      await fetchHostProfile(user.id);
      await refreshRoles(); // Refresh roles after creating host profile
    }

    return { error };
  };

  return {
    user,
    session,
    host,
    loading,
    submitApplication,
    createHostProfile,
  };
}