import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Shield, Eye, Users, Globe } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PrivacyPreferences {
  profile_visibility: 'public' | 'friends' | 'private';
  show_events_attended: boolean;
  show_following_list: boolean;
  show_followers_list: boolean;
  allow_friend_requests: boolean;
  allow_event_invitations: boolean;
  show_online_status: boolean;
  allow_search_by_email: boolean;
  show_location: boolean;
  data_processing_consent: boolean;
  marketing_emails: boolean;
  analytics_tracking: boolean;
}

export function PrivacySettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [preferences, setPreferences] = useState<PrivacyPreferences>({
    profile_visibility: 'public',
    show_events_attended: true,
    show_following_list: true,
    show_followers_list: true,
    allow_friend_requests: true,
    allow_event_invitations: true,
    show_online_status: true,
    allow_search_by_email: false,
    show_location: true,
    data_processing_consent: true,
    marketing_emails: false,
    analytics_tracking: true,
  });

  useEffect(() => {
    if (user) {
      loadPrivacyPreferences();
    }
  }, [user]);

  const loadPrivacyPreferences = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // For now, we'll use a simple approach with user_preferences table
      // In a real app, you'd want a dedicated privacy_settings table
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        // Extract privacy settings from existing data or use defaults
        const privacyData = (data as any).privacy_settings || {};
        setPreferences(prev => ({
          ...prev,
          ...privacyData
        }));
      }
    } catch (error) {
      console.error('Error loading privacy preferences:', error);
      toast({
        title: "Error",
        description: "Failed to load privacy settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const savePrivacyPreferences = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Check if user preferences exist
      const { data: existingData } = await supabase
        .from('user_preferences')
        .select('id')
        .eq('user_id', user.id)
        .single();

      const updateData = { ...(existingData || {}), privacy_settings: preferences };

      if (existingData) {
        // Update existing preferences
        const { error } = await supabase
          .from('user_preferences')
          .update(updateData)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        // Create new preferences record
        const { error } = await supabase
          .from('user_preferences')
          .insert({
            user_id: user.id,
            privacy_settings: preferences
          } as any);

        if (error) throw error;
      }

      toast({
        title: "Privacy Settings Saved",
        description: "Your privacy preferences have been updated successfully.",
      });
    } catch (error) {
      console.error('Error saving privacy preferences:', error);
      toast({
        title: "Error",
        description: "Failed to save privacy settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof PrivacyPreferences, value: any) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Privacy Settings</h2>
        </div>
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-muted rounded-lg"></div>
          <div className="h-32 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Shield className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Privacy Settings</h2>
      </div>

      {/* Profile Visibility */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Eye className="h-4 w-4" />
            <span>Profile Visibility</span>
          </CardTitle>
          <CardDescription>
            Control who can see your profile and information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Profile visibility</Label>
              <p className="text-sm text-muted-foreground">Who can see your profile</p>
            </div>
            <Select
              value={preferences.profile_visibility}
              onValueChange={(value: 'public' | 'friends' | 'private') => 
                updatePreference('profile_visibility', value)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">
                  <div className="flex items-center space-x-2">
                    <Globe className="h-3 w-3" />
                    <span>Public</span>
                  </div>
                </SelectItem>
                <SelectItem value="friends">
                  <div className="flex items-center space-x-2">
                    <Users className="h-3 w-3" />
                    <span>Friends</span>
                  </div>
                </SelectItem>
                <SelectItem value="private">
                  <div className="flex items-center space-x-2">
                    <Shield className="h-3 w-3" />
                    <span>Private</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Show events attended</Label>
              <p className="text-sm text-muted-foreground">Display your event history on profile</p>
            </div>
            <Switch
              checked={preferences.show_events_attended}
              onCheckedChange={(checked) => updatePreference('show_events_attended', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show following list</Label>
              <p className="text-sm text-muted-foreground">Let others see who you follow</p>
            </div>
            <Switch
              checked={preferences.show_following_list}
              onCheckedChange={(checked) => updatePreference('show_following_list', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show followers list</Label>
              <p className="text-sm text-muted-foreground">Let others see your followers</p>
            </div>
            <Switch
              checked={preferences.show_followers_list}
              onCheckedChange={(checked) => updatePreference('show_followers_list', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show location</Label>
              <p className="text-sm text-muted-foreground">Display your location on profile</p>
            </div>
            <Switch
              checked={preferences.show_location}
              onCheckedChange={(checked) => updatePreference('show_location', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Social Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-4 w-4" />
            <span>Social Interactions</span>
          </CardTitle>
          <CardDescription>
            Control how others can interact with you
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Allow friend requests</Label>
              <p className="text-sm text-muted-foreground">Let people send you friend requests</p>
            </div>
            <Switch
              checked={preferences.allow_friend_requests}
              onCheckedChange={(checked) => updatePreference('allow_friend_requests', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Allow event invitations</Label>
              <p className="text-sm text-muted-foreground">Let people invite you to events</p>
            </div>
            <Switch
              checked={preferences.allow_event_invitations}
              onCheckedChange={(checked) => updatePreference('allow_event_invitations', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show online status</Label>
              <p className="text-sm text-muted-foreground">Let friends see when you're online</p>
            </div>
            <Switch
              checked={preferences.show_online_status}
              onCheckedChange={(checked) => updatePreference('show_online_status', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Allow search by email</Label>
              <p className="text-sm text-muted-foreground">Let people find you using your email</p>
            </div>
            <Switch
              checked={preferences.allow_search_by_email}
              onCheckedChange={(checked) => updatePreference('allow_search_by_email', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Data & Marketing */}
      <Card>
        <CardHeader>
          <CardTitle>Data & Marketing</CardTitle>
          <CardDescription>
            Control how your data is used
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Marketing emails</Label>
              <p className="text-sm text-muted-foreground">Receive promotional emails and updates</p>
            </div>
            <Switch
              checked={preferences.marketing_emails}
              onCheckedChange={(checked) => updatePreference('marketing_emails', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Analytics tracking</Label>
              <p className="text-sm text-muted-foreground">Help improve the app with usage analytics</p>
            </div>
            <Switch
              checked={preferences.analytics_tracking}
              onCheckedChange={(checked) => updatePreference('analytics_tracking', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Data processing consent</Label>
              <p className="text-sm text-muted-foreground">Required for core app functionality</p>
            </div>
            <Switch
              checked={preferences.data_processing_consent}
              onCheckedChange={(checked) => updatePreference('data_processing_consent', checked)}
              disabled={true}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={savePrivacyPreferences} disabled={saving}>
          {saving ? "Saving..." : "Save Privacy Settings"}
        </Button>
      </div>
    </div>
  );
}