import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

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

interface Following {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  following_profile?: Profile;
}

interface FollowingModalProps {
  isOpen: boolean;
  onClose: () => void;
  following: Following[];
  title?: string;
}

export function FollowingModal({ isOpen, onClose, following, title = "Following" }: FollowingModalProps) {
  const navigate = useNavigate();
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[600px] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            {title}
          </DialogTitle>
          <DialogDescription>
            You follow {following.length} {following.length === 1 ? 'person' : 'people'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto">
          {following.length === 0 ? (
            <div className="text-center py-8">
              <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Not following anyone yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {following.map((follow) => {
                const profile = follow.following_profile;
                if (!profile) return null;

                return (
                  <div key={follow.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => { onClose(); navigate(`/profile/${profile.user_id}`); }}>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback>
                        {profile.display_name?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {profile.display_name || 'Unknown User'}
                      </p>
                      {profile.bio && (
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {profile.bio}
                        </p>
                      )}
                    </div>

                    {profile.interests && profile.interests.length > 0 && (
                      <div className="flex-shrink-0">
                        <Badge variant="secondary" className="text-xs">
                          {profile.interests.length} interests
                        </Badge>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}