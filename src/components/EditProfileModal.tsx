import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  email: string | null;
  bio: string | null;
  location: string | null;
  interests: string[] | null;
  account_type?: 'user' | 'host' | 'admin';
}

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile | null;
  onProfileUpdated: () => void;
  isAdmin?: boolean;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdated,
  isAdmin = false
}) => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [interests, setInterests] = useState('');
  const [accountType, setAccountType] = useState<'user' | 'host' | 'admin'>('user');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile && isOpen) {
      setDisplayName(profile.display_name || '');
      setEmail(profile.email || '');
      setBio(profile.bio || '');
      setLocation(profile.location || '');
      setInterests(profile.interests?.join(', ') || '');
      setAccountType(profile.account_type || 'user');
    }
  }, [profile, isOpen]);

  const handleSave = async () => {
    if (!profile) return;

    setLoading(true);
    try {
      const interestsArray = interests
        .split(',')
        .map(interest => interest.trim())
        .filter(interest => interest.length > 0);

      // Update profile information
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim() || null,
          email: email.trim() || null,
          bio: bio.trim() || null,
          location: location.trim() || null,
          interests: interestsArray.length > 0 ? interestsArray : null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', profile.user_id);

      if (profileError) throw profileError;

      // Handle account type change if admin and type has changed
      if (isAdmin && accountType !== profile.account_type) {
        const { error: accountError } = await supabase.functions.invoke('admin-user-management', {
          body: {
            action: 'set_account_type',
            targetUserId: profile.user_id,
            accountType: accountType,
          }
        });

        if (accountError) {
          console.error('Account type change error:', accountError);
          throw new Error('Failed to update account type');
        }
      }

      toast.success(isAdmin ? 'User profile updated successfully' : 'Profile updated successfully');
      onProfileUpdated();
      onClose();
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isAdmin ? 'Edit User Profile' : 'Edit Profile'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter display name"
            />
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
            />
          </div>

          <div>
            <AddressAutocomplete
              value={location}
              onChange={(address) => setLocation(address)}
              placeholder="Enter location"
              label="Location"
            />
          </div>

          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="interests">Interests</Label>
            <Input
              id="interests"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Enter interests separated by commas"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Separate multiple interests with commas
            </p>
          </div>

          {/* Account Type Selector - Only for Admins */}
          {isAdmin && (
            <div>
              <Label htmlFor="accountType">Account Type</Label>
              <Select value={accountType} onValueChange={(value) => setAccountType(value as 'user' | 'host' | 'admin')}>
                <SelectTrigger className="w-full bg-background border border-border">
                  <SelectValue placeholder="Select account type" />
                </SelectTrigger>
                <SelectContent className="bg-background border border-border">
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="host">Host</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground mt-1">
                Changes will be applied when you save the profile
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};