import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  email?: string;
  avatar_url: string | null;
  bio?: string;
  location?: string;
  birthday?: string;
  interests?: string[];
  created_at: string;
  updated_at: string;
}

export function useProfile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrCreateProfile = async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // First, try to fetch existing profile
      const { data: existingProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (existingProfile && !fetchError) {
        setProfile(existingProfile);
        setLoading(false);
        return;
      }

      // If profile doesn't exist, create one
      if (fetchError?.code === 'PGRST116') { // No rows returned
        console.log('Creating new profile for user:', user.id);
        
        const newProfile = {
          user_id: user.id,
          email: user.email,
          display_name: user.user_metadata?.display_name || 
                       user.user_metadata?.full_name || 
                       user.email?.split('@')[0] || 
                       'User',
          avatar_url: user.user_metadata?.avatar_url || null,
          bio: null,
          location: null,
          birthday: null,
          interests: []
        };

        const { data: createdProfile, error: createError } = await supabase
          .from('profiles')
          .insert(newProfile)
          .select()
          .single();

        if (createError) {
          throw createError;
        }

        setProfile(createdProfile);
        toast({
          title: "Welcome!",
          description: "Your profile has been created. You can customize it anytime.",
        });
      } else {
        throw fetchError;
      }
    } catch (err: any) {
      console.error('Error with profile:', err);
      setError(err.message || 'Failed to load profile');
      toast({
        title: "Profile Error",
        description: "There was an issue loading your profile. Please try refreshing the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user || !profile) return false;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      
      return true;
    } catch (err: any) {
      console.error('Error updating profile:', err);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
      return false;
    }
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return false;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `avatar.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const success = await updateProfile({ avatar_url: urlData.publicUrl });
      
      if (success) {
        toast({
          title: "Success",
          description: "Avatar updated successfully",
        });
      }
      
      return success;
    } catch (err: any) {
      console.error('Error uploading avatar:', err);
      toast({
        title: "Error",
        description: "Failed to upload avatar",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    fetchOrCreateProfile();
  }, [user?.id]);

  return {
    profile,
    loading,
    error,
    updateProfile,
    uploadAvatar,
    refetchProfile: fetchOrCreateProfile
  };
}