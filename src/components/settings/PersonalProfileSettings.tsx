import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Camera, User, MapPin, Calendar, Trash2, Save, Edit3, Music, Coffee, Gamepad2, Heart, Activity } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

const VIBE_OPTIONS = [
  { id: 'music', label: 'Music', icon: Music },
  { id: 'coffee', label: 'Coffee', icon: Coffee },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
  { id: 'travel', label: 'Travel', icon: MapPin },
  { id: 'food', label: 'Food', icon: Heart },
  { id: 'sports', label: 'Sports', icon: Activity },
  { id: 'art', label: 'Art', icon: Edit3 },
  { id: 'outdoors', label: 'Outdoors', icon: Calendar }
];

interface Profile {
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
  vibe_board?: string[];
}

export function PersonalProfileSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState({
    display_name: '',
    bio: '',
    location: '',
    birthday: '',
  });
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [profileSettings, setProfileSettings] = useState({
    show_birthday: true,
    show_location: true,
    show_interests: true,
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile(data);
        setFormData({
          display_name: data.display_name || '',
          bio: data.bio || '',
          location: data.location || '',
          birthday: data.birthday || '',
        });
        setSelectedVibes((data as any).vibe_board || []);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile information",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const updateData = {
        display_name: formData.display_name,
        bio: formData.bio,
        location: formData.location,
        birthday: formData.birthday || null,
        vibe_board: selectedVibes,
      };

      if (profile) {
        // Update existing profile
        const { error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        // Create new profile
        const { error } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            email: user.email,
            ...updateData,
          });

        if (error) throw error;
      }

      toast({
        title: "Profile Updated",
        description: "Your profile has been saved successfully.",
      });
      
      // Refresh profile data
      await fetchProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setUploadingAvatar(true);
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

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      toast({
        title: "Avatar Updated",
        description: "Your profile picture has been updated successfully.",
      });
      
      await fetchProfile();
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Error",
        description: "Failed to upload avatar",
        variant: "destructive",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Avatar Removed",
        description: "Your profile picture has been removed.",
      });
      
      await fetchProfile();
    } catch (error) {
      console.error('Error removing avatar:', error);
      toast({
        title: "Error",
        description: "Failed to remove avatar",
        variant: "destructive",
      });
    }
  };

  const handleVibeToggle = (vibeId: string) => {
    setSelectedVibes(prev => {
      if (prev.includes(vibeId)) {
        return prev.filter(id => id !== vibeId);
      } else if (prev.length < 5) {
        return [...prev, vibeId];
      } else {
        toast({
          title: "Maximum Vibes Reached",
          description: "You can select up to 5 vibes only.",
          variant: "destructive",
        });
        return prev;
      }
    });
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <User className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Personal Profile</h2>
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
        <User className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Personal Profile</h2>
      </div>

      {/* Profile Picture */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Camera className="h-4 w-4" />
            <span>Profile Picture</span>
          </CardTitle>
          <CardDescription>
            Update your profile photo
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="text-lg">
                {formData.display_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            
            <div className="space-y-2">
              <div className="flex space-x-2">
                <label className="cursor-pointer">
                  <Button variant="outline" size="sm" disabled={uploadingAvatar}>
                    {uploadingAvatar ? "Uploading..." : "Change Photo"}
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                  />
                </label>
                
                {profile?.avatar_url && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Trash2 className="h-3 w-3 mr-1" />
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove Profile Picture</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove your profile picture?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRemoveAvatar}>
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Recommended: 400x400px, JPG or PNG
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Your personal details and contact information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="display_name">Display Name</Label>
              <Input
                id="display_name"
                value={formData.display_name}
                onChange={(e) => updateFormData('display_name', e.target.value)}
                placeholder="Your name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                value={user?.email || ''}
                disabled
                className="bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                Email can be changed in the Data tab
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => updateFormData('bio', e.target.value)}
              placeholder="Tell others about yourself..."
              rows={3}
              maxLength={160}
            />
            <p className="text-xs text-muted-foreground">
              {formData.bio.length}/160 characters
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <AddressAutocomplete
                value={formData.location}
                onChange={(address) => updateFormData('location', address)}
                placeholder="City, Country"
                label="Location"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="birthday">Birthday</Label>
              <Input
                id="birthday"
                type="date"
                value={formData.birthday}
                onChange={(e) => updateFormData('birthday', e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interests & Vibes */}
      <Card>
        <CardHeader>
          <CardTitle>Interests & Vibes</CardTitle>
          <CardDescription>
            Choose up to 5 vibes that represent your interests
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {VIBE_OPTIONS.map((vibe) => {
              const Icon = vibe.icon;
              const isSelected = selectedVibes.includes(vibe.id);
              
              return (
                <button
                  key={vibe.id}
                  onClick={() => handleVibeToggle(vibe.id)}
                  className={`p-3 rounded-lg border transition-all hover:scale-105 ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex flex-col items-center space-y-2">
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-medium">{vibe.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">
              Selected: {selectedVibes.length}/5
            </span>
            {selectedVibes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selectedVibes.map((vibeId) => {
                  const vibe = VIBE_OPTIONS.find(v => v.id === vibeId);
                  return vibe ? (
                    <Badge key={vibeId} variant="secondary" className="text-xs">
                      {vibe.label}
                    </Badge>
                  ) : null;
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Profile Privacy */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Display Settings</CardTitle>
          <CardDescription>
            Control what information is shown on your profile
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Show birthday</Label>
              <p className="text-sm text-muted-foreground">Display your birthday on your profile</p>
            </div>
            <Switch
              checked={profileSettings.show_birthday}
              onCheckedChange={(checked) => 
                setProfileSettings(prev => ({ ...prev, show_birthday: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show location</Label>
              <p className="text-sm text-muted-foreground">Display your location on your profile</p>
            </div>
            <Switch
              checked={profileSettings.show_location}
              onCheckedChange={(checked) => 
                setProfileSettings(prev => ({ ...prev, show_location: checked }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show interests</Label>
              <p className="text-sm text-muted-foreground">Display your vibes and interests</p>
            </div>
            <Switch
              checked={profileSettings.show_interests}
              onCheckedChange={(checked) => 
                setProfileSettings(prev => ({ ...prev, show_interests: checked }))
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Account Information */}
      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
          <CardDescription>
            Read-only account details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Account ID</Label>
              <p className="text-sm text-muted-foreground font-mono mt-1">{user?.id}</p>
            </div>
            <div>
              <Label>Member Since</Label>
              <p className="text-sm text-muted-foreground mt-1">
                {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : 'Unknown'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSaveProfile} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </div>
  );
}