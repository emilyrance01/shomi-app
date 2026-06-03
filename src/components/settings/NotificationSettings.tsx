import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Bell, Mail, MessageSquare, Calendar, Users, Heart } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface NotificationPreferences {
  // Email notifications
  email_enabled: boolean;
  email_frequency: 'immediate' | 'daily' | 'weekly' | 'never';
  email_event_invitations: boolean;
  email_friend_requests: boolean;
  email_messages: boolean;
  email_event_reminders: boolean;
  email_recommendations: boolean;
  email_marketing: boolean;

  // Push notifications
  push_enabled: boolean;
  push_event_invitations: boolean;
  push_friend_requests: boolean;
  push_messages: boolean;
  push_event_reminders: boolean;
  push_event_starting: boolean;
  push_recommendations: boolean;

  // In-app notifications
  inapp_enabled: boolean;
  inapp_event_invitations: boolean;
  inapp_friend_requests: boolean;
  inapp_messages: boolean;
  inapp_event_updates: boolean;
  inapp_social_activity: boolean;

  // Timing preferences
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  reminder_timing: 'none' | '1hour' | '3hours' | '1day' | '1week';
}

export function NotificationSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    // Email defaults
    email_enabled: true,
    email_frequency: 'daily',
    email_event_invitations: true,
    email_friend_requests: true,
    email_messages: false,
    email_event_reminders: true,
    email_recommendations: true,
    email_marketing: false,

    // Push defaults
    push_enabled: true,
    push_event_invitations: true,
    push_friend_requests: true,
    push_messages: true,
    push_event_reminders: true,
    push_event_starting: true,
    push_recommendations: false,

    // In-app defaults
    inapp_enabled: true,
    inapp_event_invitations: true,
    inapp_friend_requests: true,
    inapp_messages: true,
    inapp_event_updates: true,
    inapp_social_activity: true,

    // Timing defaults
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
    reminder_timing: '1day',
  });

  useEffect(() => {
    if (user) {
      loadNotificationPreferences();
    }
  }, [user]);

  const loadNotificationPreferences = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        // Extract notification settings from existing data or use defaults
        const notificationData = (data as any).notification_settings || {};
        setPreferences(prev => ({
          ...prev,
          ...notificationData
        }));
      }
    } catch (error) {
      console.error('Error loading notification preferences:', error);
      toast({
        title: "Error",
        description: "Failed to load notification settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveNotificationPreferences = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Check if user preferences exist
      const { data: existingData } = await supabase
        .from('user_preferences')
        .select('id')
        .eq('user_id', user.id)
        .single();

      const updateData = { ...(existingData || {}), notification_settings: preferences };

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
            notification_settings: preferences
          } as any);

        if (error) throw error;
      }

      toast({
        title: "Notification Settings Saved",
        description: "Your notification preferences have been updated successfully.",
      });
    } catch (error) {
      console.error('Error saving notification preferences:', error);
      toast({
        title: "Error",
        description: "Failed to save notification settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof NotificationPreferences, value: any) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Bell className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Notification Settings</h2>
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
        <Bell className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Notification Settings</h2>
      </div>

      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-4 w-4" />
            <span>Email Notifications</span>
          </CardTitle>
          <CardDescription>
            Control what emails you receive and how often
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Enable email notifications</Label>
              <p className="text-sm text-muted-foreground">Master switch for all email notifications</p>
            </div>
            <Switch
              checked={preferences.email_enabled}
              onCheckedChange={(checked) => updatePreference('email_enabled', checked)}
            />
          </div>

          {preferences.email_enabled && (
            <>
              <Separator />
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email frequency</Label>
                  <p className="text-sm text-muted-foreground">How often to receive digest emails</p>
                </div>
                <Select
                  value={preferences.email_frequency}
                  onValueChange={(value: 'immediate' | 'daily' | 'weekly' | 'never') => 
                    updatePreference('email_frequency', value)
                  }
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="immediate">Immediate</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="never">Never</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event invitations</Label>
                    <p className="text-sm text-muted-foreground">When someone invites you to an event</p>
                  </div>
                  <Switch
                    checked={preferences.email_event_invitations}
                    onCheckedChange={(checked) => updatePreference('email_event_invitations', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Friend requests</Label>
                    <p className="text-sm text-muted-foreground">When someone wants to follow you</p>
                  </div>
                  <Switch
                    checked={preferences.email_friend_requests}
                    onCheckedChange={(checked) => updatePreference('email_friend_requests', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Messages</Label>
                    <p className="text-sm text-muted-foreground">When you receive direct messages</p>
                  </div>
                  <Switch
                    checked={preferences.email_messages}
                    onCheckedChange={(checked) => updatePreference('email_messages', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event reminders</Label>
                    <p className="text-sm text-muted-foreground">Reminders for events you're attending</p>
                  </div>
                  <Switch
                    checked={preferences.email_event_reminders}
                    onCheckedChange={(checked) => updatePreference('email_event_reminders', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event recommendations</Label>
                    <p className="text-sm text-muted-foreground">Personalized event suggestions</p>
                  </div>
                  <Switch
                    checked={preferences.email_recommendations}
                    onCheckedChange={(checked) => updatePreference('email_recommendations', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Marketing & promotions</Label>
                    <p className="text-sm text-muted-foreground">Special offers and app updates</p>
                  </div>
                  <Switch
                    checked={preferences.email_marketing}
                    onCheckedChange={(checked) => updatePreference('email_marketing', checked)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Push Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-4 w-4" />
            <span>Push Notifications</span>
          </CardTitle>
          <CardDescription>
            Instant notifications on your device
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Enable push notifications</Label>
              <p className="text-sm text-muted-foreground">Master switch for all push notifications</p>
            </div>
            <Switch
              checked={preferences.push_enabled}
              onCheckedChange={(checked) => updatePreference('push_enabled', checked)}
            />
          </div>

          {preferences.push_enabled && (
            <>
              <Separator />
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event invitations</Label>
                    <p className="text-sm text-muted-foreground">Instant alerts for event invites</p>
                  </div>
                  <Switch
                    checked={preferences.push_event_invitations}
                    onCheckedChange={(checked) => updatePreference('push_event_invitations', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Friend requests</Label>
                    <p className="text-sm text-muted-foreground">When someone follows you</p>
                  </div>
                  <Switch
                    checked={preferences.push_friend_requests}
                    onCheckedChange={(checked) => updatePreference('push_friend_requests', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Messages</Label>
                    <p className="text-sm text-muted-foreground">New chat messages</p>
                  </div>
                  <Switch
                    checked={preferences.push_messages}
                    onCheckedChange={(checked) => updatePreference('push_messages', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event reminders</Label>
                    <p className="text-sm text-muted-foreground">Before events start</p>
                  </div>
                  <Switch
                    checked={preferences.push_event_reminders}
                    onCheckedChange={(checked) => updatePreference('push_event_reminders', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event starting soon</Label>
                    <p className="text-sm text-muted-foreground">When your events are about to begin</p>
                  </div>
                  <Switch
                    checked={preferences.push_event_starting}
                    onCheckedChange={(checked) => updatePreference('push_event_starting', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Recommendations</Label>
                    <p className="text-sm text-muted-foreground">Suggested events nearby</p>
                  </div>
                  <Switch
                    checked={preferences.push_recommendations}
                    onCheckedChange={(checked) => updatePreference('push_recommendations', checked)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* In-App Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageSquare className="h-4 w-4" />
            <span>In-App Notifications</span>
          </CardTitle>
          <CardDescription>
            Notifications within the app interface
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Enable in-app notifications</Label>
              <p className="text-sm text-muted-foreground">Show notifications in the app</p>
            </div>
            <Switch
              checked={preferences.inapp_enabled}
              onCheckedChange={(checked) => updatePreference('inapp_enabled', checked)}
            />
          </div>

          {preferences.inapp_enabled && (
            <>
              <Separator />
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event invitations</Label>
                  </div>
                  <Switch
                    checked={preferences.inapp_event_invitations}
                    onCheckedChange={(checked) => updatePreference('inapp_event_invitations', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Friend requests</Label>
                  </div>
                  <Switch
                    checked={preferences.inapp_friend_requests}
                    onCheckedChange={(checked) => updatePreference('inapp_friend_requests', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Messages</Label>
                  </div>
                  <Switch
                    checked={preferences.inapp_messages}
                    onCheckedChange={(checked) => updatePreference('inapp_messages', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Event updates</Label>
                  </div>
                  <Switch
                    checked={preferences.inapp_event_updates}
                    onCheckedChange={(checked) => updatePreference('inapp_event_updates', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Social activity</Label>
                  </div>
                  <Switch
                    checked={preferences.inapp_social_activity}
                    onCheckedChange={(checked) => updatePreference('inapp_social_activity', checked)}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Timing & Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-4 w-4" />
            <span>Timing & Schedule</span>
          </CardTitle>
          <CardDescription>
            When to send notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Quiet hours</Label>
              <p className="text-sm text-muted-foreground">Pause notifications during these hours</p>
            </div>
            <Switch
              checked={preferences.quiet_hours_enabled}
              onCheckedChange={(checked) => updatePreference('quiet_hours_enabled', checked)}
            />
          </div>

          {preferences.quiet_hours_enabled && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start time</Label>
                <Select
                  value={preferences.quiet_hours_start}
                  onValueChange={(value) => updatePreference('quiet_hours_start', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = i.toString().padStart(2, '0');
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {hour}:00
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>End time</Label>
                <Select
                  value={preferences.quiet_hours_end}
                  onValueChange={(value) => updatePreference('quiet_hours_end', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => {
                      const hour = i.toString().padStart(2, '0');
                      return (
                        <SelectItem key={hour} value={`${hour}:00`}>
                          {hour}:00
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label>Event reminder timing</Label>
              <p className="text-sm text-muted-foreground">When to remind you about upcoming events</p>
            </div>
            <Select
              value={preferences.reminder_timing}
              onValueChange={(value: 'none' | '1hour' | '3hours' | '1day' | '1week') => 
                updatePreference('reminder_timing', value)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="1hour">1 hour</SelectItem>
                <SelectItem value="3hours">3 hours</SelectItem>
                <SelectItem value="1day">1 day</SelectItem>
                <SelectItem value="1week">1 week</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={saveNotificationPreferences} disabled={saving}>
          {saving ? "Saving..." : "Save Notification Settings"}
        </Button>
      </div>
    </div>
  );
}