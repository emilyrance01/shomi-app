import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Shield, Smartphone, Globe, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SecurityPreferences {
  two_factor_enabled: boolean;
  login_notifications: boolean;
  suspicious_activity_alerts: boolean;
  session_timeout: number; // in minutes
  require_password_change: boolean;
  allow_multiple_sessions: boolean;
}

interface LoginSession {
  id: string;
  device: string;
  location: string;
  ip_address: string;
  last_active: string;
  is_current: boolean;
}

export function SecuritySettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [preferences, setPreferences] = useState<SecurityPreferences>({
    two_factor_enabled: false,
    login_notifications: true,
    suspicious_activity_alerts: true,
    session_timeout: 30, // 30 minutes
    require_password_change: false,
    allow_multiple_sessions: true,
  });

  // Mock login sessions for demonstration
  const [loginSessions] = useState<LoginSession[]>([
    {
      id: '1',
      device: 'Chrome on Windows',
      location: 'London, UK',
      ip_address: '192.168.1.100',
      last_active: new Date().toISOString(),
      is_current: true,
    },
    {
      id: '2',
      device: 'Safari on iPhone',
      location: 'London, UK',
      ip_address: '192.168.1.101',
      last_active: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      is_current: false,
    },
  ]);

  useEffect(() => {
    if (user) {
      loadSecurityPreferences();
    }
  }, [user]);

  const loadSecurityPreferences = async () => {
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
        // Extract security settings from existing data or use defaults
        const securityData = (data as any).security_settings || {};
        setPreferences(prev => ({
          ...prev,
          ...securityData
        }));
      }
    } catch (error) {
      console.error('Error loading security preferences:', error);
      toast({
        title: "Error",
        description: "Failed to load security settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSecurityPreferences = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Check if user preferences exist
      const { data: existingData } = await supabase
        .from('user_preferences')
        .select('id')
        .eq('user_id', user.id)
        .single();

      const updateData = { ...(existingData || {}), security_settings: preferences };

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
            security_settings: preferences
          } as any);

        if (error) throw error;
      }

      toast({
        title: "Security Settings Saved",
        description: "Your security preferences have been updated successfully.",
      });
    } catch (error) {
      console.error('Error saving security preferences:', error);
      toast({
        title: "Error",
        description: "Failed to save security settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof SecurityPreferences, value: any) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleTwoFactorSetup = () => {
    // In a real app, this would open a 2FA setup flow
    toast({
      title: "Two-Factor Authentication",
      description: "2FA setup will be available in a future update.",
    });
  };

  const handleTerminateSession = (sessionId: string) => {
    // In a real app, this would terminate the specific session
    toast({
      title: "Session Terminated",
      description: "The selected session has been terminated.",
    });
  };

  const formatLastActive = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 5) {
      return 'Active now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Security Settings</h2>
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
        <h2 className="text-lg font-semibold">Security Settings</h2>
      </div>

      {/* Two-Factor Authentication */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Smartphone className="h-4 w-4" />
            <span>Two-Factor Authentication</span>
          </CardTitle>
          <CardDescription>
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Enable two-factor authentication</Label>
              <p className="text-sm text-muted-foreground">
                Use an authenticator app to secure your account
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {preferences.two_factor_enabled ? (
                <Badge variant="default" className="bg-green-500">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Enabled
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Disabled
                </Badge>
              )}
            </div>
          </div>
          
          {!preferences.two_factor_enabled && (
            <Button onClick={handleTwoFactorSetup} variant="outline">
              Set up 2FA
            </Button>
          )}
          
          {preferences.two_factor_enabled && (
            <div className="space-y-2">
              <Button variant="outline" size="sm">
                View Recovery Codes
              </Button>
              <Button variant="destructive" size="sm">
                Disable 2FA
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Security Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4" />
            <span>Security Alerts</span>
          </CardTitle>
          <CardDescription>
            Get notified about security events
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Login notifications</Label>
              <p className="text-sm text-muted-foreground">
                Get alerted when someone logs into your account
              </p>
            </div>
            <Switch
              checked={preferences.login_notifications}
              onCheckedChange={(checked) => updatePreference('login_notifications', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Suspicious activity alerts</Label>
              <p className="text-sm text-muted-foreground">
                Get notified about unusual account activity
              </p>
            </div>
            <Switch
              checked={preferences.suspicious_activity_alerts}
              onCheckedChange={(checked) => updatePreference('suspicious_activity_alerts', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Session Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-4 w-4" />
            <span>Session Management</span>
          </CardTitle>
          <CardDescription>
            Manage your active sessions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Allow multiple sessions</Label>
              <p className="text-sm text-muted-foreground">
                Stay logged in on multiple devices
              </p>
            </div>
            <Switch
              checked={preferences.allow_multiple_sessions}
              onCheckedChange={(checked) => updatePreference('allow_multiple_sessions', checked)}
            />
          </div>

          <Separator />

          <div>
            <Label className="text-base font-medium">Active Sessions</Label>
            <p className="text-sm text-muted-foreground mb-4">
              These devices are currently logged into your account
            </p>
            
            <div className="space-y-3">
              {loginSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {session.device.includes('iPhone') ? (
                        <Smartphone className="h-5 w-5" />
                      ) : (
                        <Globe className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="font-medium text-sm">{session.device}</p>
                        {session.is_current && (
                          <Badge variant="default" className="text-xs">
                            Current
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {session.location} • {session.ip_address}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatLastActive(session.last_active)}
                      </p>
                    </div>
                  </div>
                  
                  {!session.is_current && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTerminateSession(session.id)}
                    >
                      Terminate
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Password Security */}
      <Card>
        <CardHeader>
          <CardTitle>Password Security</CardTitle>
          <CardDescription>
            Password requirements and policies
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Require password change every 90 days</Label>
              <p className="text-sm text-muted-foreground">
                Force regular password updates for better security
              </p>
            </div>
            <Switch
              checked={preferences.require_password_change}
              onCheckedChange={(checked) => updatePreference('require_password_change', checked)}
            />
          </div>

          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-medium text-sm mb-2">Password Strength Requirements</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• At least 8 characters long</li>
              <li>• Contains both uppercase and lowercase letters</li>
              <li>• Includes at least one number</li>
              <li>• Contains at least one special character</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={saveSecurityPreferences} disabled={saving}>
          {saving ? "Saving..." : "Save Security Settings"}
        </Button>
      </div>
    </div>
  );
}