import { useState, useEffect } from 'react';
import { Check, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface GoingWithSelectorProps {
  eventId: string;
  eventTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Profile {
  id: string;
  user_id: string;
  display_name: string;
}

export function GoingWithSelector({ 
  eventId, 
  eventTitle, 
  isOpen, 
  onClose, 
  onSuccess 
}: GoingWithSelectorProps) {
  const [followedUsers, setFollowedUsers] = useState<Profile[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && user) {
      fetchFollowedUsers();
    }
  }, [isOpen, user]);

  const fetchFollowedUsers = async () => {
    if (!user) return;
    
    setLoadingUsers(true);
    try {
      const { data: follows, error: followsError } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');

      if (followsError) throw followsError;

      const followingIds = (follows || []).map((f: any) => f.following_id);
      if (followingIds.length === 0) {
        setFollowedUsers([]);
        return;
      }

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, user_id, display_name')
        .in('user_id', followingIds);

      if (profilesError) throw profilesError;

      setFollowedUsers((profilesData as any) || []);
    } catch (error) {
      console.error('Error fetching followed users:', error);
      toast({
        title: "Error",
        description: "Failed to load your followed users.",
        variant: "destructive",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUserToggle = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleCreateGroup = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // First save user as going to the event
      await supabase
        .from('user_events')
        .upsert({
          user_id: user.id,
          event_id: eventId,
          status: 'going'
        });

      // Create the group
      const { data: group, error: groupError } = await supabase
        .from('event_groups')
        .insert({
          event_id: eventId,
          creator_id: user.id,
          name: selectedUsers.size > 0 ? `${eventTitle} Group` : `${eventTitle} - Going Solo`
        })
        .select()
        .single();

      if (groupError) throw groupError;

      // Add creator to group (and selected users if any)
      const membersToAdd = [
        { group_id: group.id, user_id: user.id },
        ...Array.from(selectedUsers).map(userId => ({
          group_id: group.id,
          user_id: userId
        }))
      ];

      const { error: membersError } = await supabase
        .from('event_group_members')
        .insert(membersToAdd);

      if (membersError) throw membersError;

      const description = selectedUsers.size > 0 
        ? `You've created a group with ${selectedUsers.size} ${selectedUsers.size === 1 ? 'person' : 'people'} for ${eventTitle}.`
        : `You're going to ${eventTitle}! A personal chat has been created.`;

      toast({
        title: "Group created!",
        description,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating group:', error);
      toast({
        title: "Error",
        description: "Failed to create group. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Going with friends
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Select friends you follow to create a group chat for {eventTitle}
          </p>

          {loadingUsers ? (
            <div className="text-center py-4">
              <div className="text-sm text-muted-foreground">Loading your friends...</div>
            </div>
          ) : followedUsers.length === 0 ? (
            <div className="text-center py-4">
              <div className="text-sm text-muted-foreground">
                You haven't followed anyone yet. Start following people to create groups!
              </div>
            </div>
          ) : (
            <ScrollArea className="max-h-60">
              <div className="space-y-3">
                {followedUsers.map((profile) => (
                  <div key={profile.user_id} className="flex items-center space-x-3">
                    <Checkbox
                      id={profile.user_id}
                      checked={selectedUsers.has(profile.user_id)}
                      onCheckedChange={() => handleUserToggle(profile.user_id)}
                    />
                    <div className="flex items-center space-x-2 flex-1">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {profile.display_name?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <Label
                        htmlFor={profile.user_id}
                        className="flex-1 text-sm font-medium cursor-pointer"
                      >
                        {profile.display_name || 'Unknown User'}
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleCreateGroup}
              disabled={loading || loadingUsers}
              className="flex-1"
            >
              {loading ? (
                "Creating..."
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  {selectedUsers.size > 0 
                    ? `Create Group (${selectedUsers.size})` 
                    : 'Going Solo'
                  }
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}