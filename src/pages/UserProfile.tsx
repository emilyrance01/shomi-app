import { useState, useEffect } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Camera, Menu, User, Building2, LogOut, Plus, Heart, Calendar, Users, Activity, MapPin, Edit3, Music, Coffee, Gamepad2, Settings } from "lucide-react";

import { useNavigate } from "react-router-dom";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

import { FollowersModal } from "@/components/FollowersModal";
import { FollowingModal } from "@/components/FollowingModal";
import ProfileGallery from "@/components/profile/ProfileGallery";
import { useUserEvents } from "@/hooks/useUserEvents";
import { sampleEvents } from "@/data/sampleEvents";
import NotificationsPanel from "@/components/NotificationsPanel";

interface Follower {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  follower_profile?: any;
  following_profile?: any;
}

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

export default function UserProfile() {
  const { user, signOut } = useAuth();
  const { profile, loading, updateProfile, uploadAvatar } = useProfile();
  const navigate = useNavigate();
  
  const [followers, setFollowers] = useState<Follower[]>([]);
  const [following, setFollowing] = useState<Follower[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [followedHosts, setFollowedHosts] = useState<any[]>([]);
  const [followedVenues, setFollowedVenues] = useState<any[]>([]);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [isVibeDialogOpen, setIsVibeDialogOpen] = useState(false);
  const { getGoingEvents } = useUserEvents();
  const goingEvents = getGoingEvents();

  // Build recent attended list from saved "going" events
  const sortedByRecent = [...goingEvents].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const recentIds = sortedByRecent.map(e => e.event_id);
  const orderMap = new Map(recentIds.map((id, idx) => [id, idx] as const));
  const myEvents = sampleEvents
    .filter(ev => recentIds.includes(ev.id))
    .sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

  // Past events (completed ones from going events)
  const pastEvents = myEvents.filter(event => new Date(event.date) < new Date());
  const upcomingEvents = myEvents.filter(event => new Date(event.date) >= new Date());

  // Modal states
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [followingModalOpen, setFollowingModalOpen] = useState(false);
  
  // Form state
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [bio, setBio] = useState(profile?.bio || "");
  
  

  useEffect(() => {
    if (!user) return;
    
    const fetchFollowers = async () => {
      const { data } = await supabase
        .from('user_follows')
        .select('*')
        .eq('following_id', user.id)
        .eq('status', 'accepted');
      
      if (data && data.length > 0) {
        const ids = data.map(f => f.follower_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio, interests, location, id, created_at')
          .in('user_id', ids);
        
        setFollowers(data.map(f => ({
          ...f,
          follower_profile: profiles?.find(p => p.user_id === f.follower_id)
        })));
      } else {
        setFollowers([]);
      }
    };

    const fetchFollowing = async () => {
      const { data } = await supabase
        .from('user_follows')
        .select('*')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');
      
      if (data && data.length > 0) {
        const ids = data.map(f => f.following_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio, interests, location, id, created_at')
          .in('user_id', ids);
        
        setFollowing(data.map(f => ({
          ...f,
          following_profile: profiles?.find(p => p.user_id === f.following_id)
        })));
      } else {
        setFollowing([]);
      }
    };

    fetchFollowers();
    fetchFollowing();
  }, [user]);

  const handleSaveProfile = async () => {
    const success = await updateProfile({
      display_name: displayName,
      bio,
      interests: selectedVibes,
    });
    
    if (success) {
      setIsEditing(false);
    }
  };

  const handleVibeToggle = (vibeId: string) => {
    setSelectedVibes(prev => {
      if (prev.includes(vibeId)) {
        return prev.filter(id => id !== vibeId);
      } else if (prev.length < 5) {
        return [...prev, vibeId];
      }
      return prev;
    });
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    await uploadAvatar(file);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Welcome!</h2>
          <p className="text-muted-foreground mb-4">Let's set up your profile.</p>
          <Button onClick={() => setIsEditing(true)}>Create Profile</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Profile Info */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          {/* Profile Picture */}
          <div className="relative">
            <Avatar className="h-10 w-10">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="text-sm font-semibold">
                {profile.display_name?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            {isEditing && (
              <label className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1 cursor-pointer hover:bg-primary/90">
                <Camera className="h-2.5 w-2.5" />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </label>
            )}
          </div>
          
          {/* Username */}
          {isEditing ? (
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="text-lg font-semibold border-0 px-0 bg-transparent focus-visible:ring-0 w-32"
            />
          ) : (
            <h1 className="text-lg font-semibold">{profile.display_name || 'Unnamed User'}</h1>
          )}
        </div>
        
        <div className="flex items-center gap-1">
          <NotificationsPanel />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-50 bg-background border shadow-lg">
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/preferences')}>
                <Activity className="mr-2 h-4 w-4" />
                Preferences
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={async () => { await signOut(); navigate('/'); }}>
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {/* Stats and Bio Section */}
        <div className="flex justify-center gap-8 mb-6">
          <div className="text-center">
            <div className="text-xl font-bold">{upcomingEvents.length}</div>
            <div className="text-sm text-muted-foreground">Events</div>
          </div>
          <button
            onClick={() => setFollowersModalOpen(true)}
            className="text-center hover:opacity-80"
          >
            <div className="text-xl font-bold">{followers.length}</div>
            <div className="text-sm text-muted-foreground">Followers</div>
          </button>
          <button
            onClick={() => setFollowingModalOpen(true)}
            className="text-center hover:opacity-80"
          >
            <div className="text-xl font-bold">{following.length}</div>
            <div className="text-sm text-muted-foreground">Following</div>
          </button>
        </div>

        {/* Bio */}
        <div className="mb-6">
          {isEditing ? (
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
              className="w-full"
            />
          ) : (
              <p className="text-sm text-left text-muted-foreground">
                {profile.bio || 'Tap "Edit Profile" to add a bio'}
              </p>
          )}
        </div>


        {/* Edit Profile Button */}
        {!isEditing ? (
          <Button 
            onClick={() => setIsEditing(true)} 
            variant="outline" 
            className="w-full mb-6"
          >
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2 mb-6">
            <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSaveProfile} className="flex-1">
              Save Changes
            </Button>
          </div>
        )}

        {/* Next Event */}
        {upcomingEvents.length > 0 && (
          <section className="mb-8">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Next Event</h3>
            <div 
              className="relative rounded-2xl overflow-hidden cursor-pointer group"
              onClick={() => navigate(`/event/${upcomingEvents[0].id}`)}
            >
              <div className="aspect-[2/1]">
                <img 
                  src={upcomingEvents[0].image} 
                  alt={upcomingEvents[0].title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <p className="text-white/70 text-xs font-medium uppercase tracking-wide">
                  {new Date(upcomingEvents[0].date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
                <h4 className="text-white font-bold text-lg leading-tight mt-0.5">{upcomingEvents[0].title}</h4>
                <p className="text-white/60 text-xs mt-1">{upcomingEvents[0].location}</p>
              </div>
            </div>
          </section>
        )}

        {/* Photos - Horizontal Scroll */}
        <section className="mb-8">
          <ProfileGallery boxed={false} title="" />
        </section>

        {/* Event History */}
        <section className="mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Event History</h3>
          {myEvents.length === 0 ? (
            <div className="text-center py-6">
              <Calendar className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No event history yet</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/search')}>
                Discover Events
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {myEvents.map(event => (
                <div 
                  key={event.id} 
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => navigate(`/event/${event.id}`)}
                >
                  <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-muted">
                    <img 
                      src={event.image} 
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate group-hover:text-primary transition-colors">{event.title}</h4>
                    <p className="text-xs text-muted-foreground">{event.location}</p>
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>


      {/* Modals */}
      <FollowersModal 
        isOpen={followersModalOpen} 
        onClose={() => setFollowersModalOpen(false)}
        followers={followers}
      />
      <FollowingModal 
        isOpen={followingModalOpen} 
        onClose={() => setFollowingModalOpen(false)}
        following={following}
      />


    </div>
  );
}