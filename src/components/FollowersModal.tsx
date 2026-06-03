import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, UserCheck, UserX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
}

interface Follower {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  follower_profile?: Profile;
}

interface PendingRequest {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  status: string;
}

interface FollowersModalProps {
  isOpen: boolean;
  onClose: () => void;
  followers: Follower[];
  title?: string;
  pendingRequests?: PendingRequest[];
  pendingRequestProfiles?: Profile[];
  onAcceptRequest?: (followId: string) => void;
  onDeclineRequest?: (followId: string) => void;
}

export function FollowersModal({ 
  isOpen, onClose, followers, title = "Followers",
  pendingRequests = [], pendingRequestProfiles = [],
  onAcceptRequest, onDeclineRequest
}: FollowersModalProps) {
  const navigate = useNavigate();
  const hasPending = pendingRequests.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[600px] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {followers.length} {followers.length === 1 ? 'follower' : 'followers'}
            {hasPending && ` · ${pendingRequests.length} pending`}
          </DialogDescription>
        </DialogHeader>

        {hasPending ? (
          <Tabs defaultValue="requests" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="requests" className="relative">
                Requests
                <span className="ml-1.5 bg-green-500 text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 inline-flex items-center justify-center">
                  {pendingRequests.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="followers">Followers ({followers.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="requests" className="flex-1 overflow-y-auto mt-2">
              <div className="space-y-2">
                {pendingRequests.map((request) => {
                  const profile = pendingRequestProfiles.find(p => p.user_id === request.follower_id);
                  if (!profile) return null;
                  return (
                    <div key={request.id} className="flex items-center gap-3 p-2 rounded-lg">
                      <Avatar className="h-10 w-10 cursor-pointer" onClick={() => { onClose(); navigate(`/profile/${profile.user_id}`); }}>
                        <AvatarImage src={profile.avatar_url || undefined} />
                        <AvatarFallback>{profile.display_name?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{profile.display_name || 'Unknown'}</p>
                        {profile.bio && <p className="text-xs text-muted-foreground truncate">{profile.bio}</p>}
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="default" className="h-8 gap-1" onClick={() => onAcceptRequest?.(request.id)}>
                          <UserCheck className="h-3.5 w-3.5" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" className="h-8" onClick={() => onDeclineRequest?.(request.id)}>
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>
            <TabsContent value="followers" className="flex-1 overflow-y-auto mt-2">
              <FollowersList followers={followers} onClose={onClose} />
            </TabsContent>
          </Tabs>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <FollowersList followers={followers} onClose={onClose} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FollowersList({ followers, onClose }: { followers: Follower[]; onClose: () => void }) {
  const navigate = useNavigate();
  if (followers.length === 0) {
    return (
      <div className="text-center py-8">
        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No followers yet</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {followers.map((follower) => {
        const profile = follower.follower_profile;
        if (!profile) return null;
        return (
          <div key={follower.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => { onClose(); navigate(`/profile/${profile.user_id}`); }}>
            <Avatar className="h-10 w-10">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback>{profile.display_name?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{profile.display_name || 'Unknown User'}</p>
              {profile.bio && <p className="text-xs text-muted-foreground truncate mt-1">{profile.bio}</p>}
            </div>
            {profile.interests && profile.interests.length > 0 && (
              <Badge variant="secondary" className="text-xs">{profile.interests.length} interests</Badge>
            )}
          </div>
        );
      })}
    </div>
  );
}
