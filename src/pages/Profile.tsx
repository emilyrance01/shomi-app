import { useState, useEffect } from "react";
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
import { Camera, Menu, LogOut, Heart, Calendar, Users, Activity, MapPin, Edit3, Music, Coffee, Gamepad2, Settings, UserCheck, UserX, Clock } from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

import { FollowersModal } from "@/components/FollowersModal";
import { FollowingModal } from "@/components/FollowingModal";
import ProfileGallery from "@/components/profile/ProfileGallery";
import { useUserEvents } from "@/hooks/useUserEvents";
import { useEventHistory } from "@/hooks/useEventHistory";
import { sampleEvents } from "@/data/sampleEvents";
import NotificationsPanel from "@/components/NotificationsPanel";
import { cn } from "@/lib/utils";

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

interface Follower {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  follower_profile?: Profile;
  following_profile?: Profile;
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

export default function Profile() {
  const { user, loading, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [followers, setFollowers] = useState<Follower[]>([]);
  const [following, setFollowing] = useState<Follower[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [pendingRequestProfiles, setPendingRequestProfiles] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [followedHosts, setFollowedHosts] = useState<any[]>([]);
  const [followedVenues, setFollowedVenues] = useState<any[]>([]);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [isVibeDialogOpen, setIsVibeDialogOpen] = useState(false);
  const { getGoingEvents } = useUserEvents();
  const goingEvents = getGoingEvents();
  const { pastEvents: historyPastEvents, upcomingEvents: historyUpcoming, eventHistory } = useEventHistory();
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
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  
  

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
      return;
    }
    
    if (user) {
      fetchProfile();
      fetchFollowers();
      fetchFollowing();
      fetchFollowedHosts();
      fetchFollowedVenues();
    }
  }, [user, loading, navigate]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      setProfile(data);
      setDisplayName(data.display_name || '');
      setBio(data.bio || '');
      // Handle vibe_board safely
      setSelectedVibes((data as any).vibe_board || []);
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFollowers = async () => {
    if (!user) return;
    
    try {
      // Get accepted followers (people who follow this user and were accepted)
      const { data: followData, error: followError } = await supabase
        .from('user_follows')
        .select('*')
        .eq('following_id', user.id)
        .eq('status', 'accepted');

      if (followError) throw followError;

      // Get pending follow requests
      const { data: pendingData } = await supabase
        .from('user_follows')
        .select('*')
        .eq('following_id', user.id)
        .eq('status', 'pending');

      setPendingRequests(pendingData || []);

      // Get profiles for followers
      if (followData && followData.length > 0) {
        const followerIds = followData.map(f => f.follower_id);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio, interests, location, id, created_at')
          .in('user_id', followerIds);

        if (profileError) throw profileError;

        const followersWithProfiles = followData.map(follow => ({
          ...follow,
          follower_profile: profileData?.find(p => p.user_id === follow.follower_id)
        }));
        
        setFollowers(followersWithProfiles);
      } else {
        setFollowers([]);
      }

      // Get profiles for pending requests
      if (pendingData && pendingData.length > 0) {
        const pendingIds = pendingData.map(f => f.follower_id);
        const { data: pendingProfiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio, interests, location, id, created_at')
          .in('user_id', pendingIds);

        setPendingRequestProfiles(pendingProfiles || []);
      } else {
        setPendingRequestProfiles([]);
      }
    } catch (error) {
      console.error('Error fetching followers:', error);
      setFollowers([]);
    }
  };

  const fetchFollowing = async () => {
    if (!user) return;
    
    try {
      // Get following (people this user follows, only accepted)
      const { data: followData, error: followError } = await supabase
        .from('user_follows')
        .select('*')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');

      if (followError) throw followError;

      // Get profiles for following
      if (followData && followData.length > 0) {
        const followingIds = followData.map(f => f.following_id);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url, bio, interests, location, id, created_at')
          .in('user_id', followingIds);

        if (profileError) throw profileError;

        const followingWithProfiles = followData.map(follow => ({
          ...follow,
          following_profile: profileData?.find(p => p.user_id === follow.following_id)
        }));
        
        setFollowing(followingWithProfiles);
      } else {
        setFollowing([]);
      }
    } catch (error) {
      console.error('Error fetching following:', error);
      setFollowing([]);
    }
  };

  const fetchFollowedHosts = async () => {
    if (!user) return;
    try {
      const { data: rel, error } = await supabase
        .from('user_follow_hosts')
        .select('host_id')
        .eq('user_id', user.id);
      if (error) throw error;
      if (rel && rel.length) {
        const ids = rel.map((r: any) => r.host_id);
        const { data: hosts } = await supabase
          .from('hosts')
          .select('id, organization_name')
          .in('id', ids);
        setFollowedHosts(hosts || []);
      } else {
        setFollowedHosts([]);
      }
    } catch (e) {
      console.error('Error fetching followed hosts:', e);
      setFollowedHosts([]);
    }
  };

  const fetchFollowedVenues = async () => {
    if (!user) return;
    try {
      const { data: rel, error } = await supabase
        .from('user_follow_venues')
        .select('venue_id')
        .eq('user_id', user.id);
      if (error) throw error;
      if (rel && rel.length) {
        const ids = rel.map((r: any) => r.venue_id);
        const { data: venues } = await supabase
          .from('venues')
          .select('id, name')
          .in('id', ids);
        setFollowedVenues(venues || []);
      } else {
        setFollowedVenues([]);
      }
    } catch (e) {
      console.error('Error fetching followed venues:', e);
      setFollowedVenues([]);
    }
  };

  const handleSaveProfile = async () => {
    if (!user || !profile) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName,
          bio,
          vibe_board: selectedVibes,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      
      setIsEditing(false);
      fetchProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: "Failed to update profile",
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
      }
      return prev;
    });
  };

  const handleAcceptRequest = async (followId: string) => {
    try {
      const { error } = await supabase
        .from('user_follows')
        .update({ status: 'accepted' })
        .eq('id', followId);

      if (error) throw error;

      toast({ title: "Accepted", description: "Follow request accepted!" });
      fetchFollowers();
    } catch (error) {
      console.error('Error accepting request:', error);
      toast({ title: "Error", description: "Failed to accept request", variant: "destructive" });
    }
  };

  const handleDeclineRequest = async (followId: string) => {
    try {
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('id', followId);

      if (error) throw error;

      toast({ title: "Declined", description: "Follow request declined." });
      fetchFollowers();
    } catch (error) {
      console.error('Error declining request:', error);
      toast({ title: "Error", description: "Failed to decline request", variant: "destructive" });
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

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
        title: "Success",
        description: "Avatar updated successfully",
      });
      
      fetchProfile();
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Error",
        description: "Failed to upload avatar",
        variant: "destructive",
      });
    }
  };

  // Set avatar from a provided URL (one-time per browser)
  const setAvatarFromUrl = async (url: string) => {
    if (!user) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const ext = (blob.type && blob.type.split('/')[1]) || 'png';
      const fileName = `${user.id}.${ext}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      toast({ title: 'Success', description: 'Profile photo updated' });
      fetchProfile();
    } catch (e) {
      console.error('Error setting avatar from URL:', e);
      toast({ title: 'Error', description: 'Failed to set profile photo', variant: 'destructive' });
    }
  };

  useEffect(() => {
    if (!user) return;
    const key = `avatar-import-done-${user.id}`;
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(key) === '1') return;
    const url = '/lovable-uploads/835ffdd8-23a1-4d11-9310-1d99d4115889.png';
    setAvatarFromUrl(url).finally(() => {
      try { localStorage.setItem(key, '1'); } catch {}
    });
  }, [user]);

  if (loading || isLoading) {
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
          <h2 className="text-xl font-semibold mb-2">Profile not found</h2>
          <p className="text-muted-foreground">Unable to load your profile.</p>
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
            <Avatar className="!h-20 !w-20">
              <AvatarImage src={profile.avatar_url || undefined} className="object-cover" />
              <AvatarFallback className="text-xl font-semibold">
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
        
        <div className="flex items-center gap-2">
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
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
        <div className="mb-6">
          {/* Stats Row */}
          <div className="flex items-center gap-6 mb-4">
            <div className="text-center">
              <div className="text-sm font-semibold">{upcomingEvents.length}</div>
              <div className="text-sm">events</div>
            </div>
            <button 
              onClick={() => setFollowersModalOpen(true)}
              className="relative text-center hover:opacity-70 transition-opacity"
            >
              {pendingRequests.length > 0 && (
                <span className="absolute -top-2 -right-3 bg-green-500 text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center animate-pulse">
                  {pendingRequests.length}
                </span>
              )}
              <div className="text-sm font-semibold">{followers.length}</div>
              <div className="text-sm">followers</div>
            </button>
            <button 
              onClick={() => setFollowingModalOpen(true)}
              className="text-center hover:opacity-70 transition-opacity"
            >
              <div className="text-sm font-semibold">{following.length}</div>
              <div className="text-sm">following</div>
            </button>
          </div>

          {/* Bio */}
          {isEditing ? (
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A little about yourself... ✨"
              rows={2}
              className="resize-none mb-4"
            />
          ) : (
            <div className="mb-4">
              {profile.bio && (
                <p className="text-sm leading-relaxed text-left">{profile.bio}</p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button 
              variant={isEditing ? "default" : "outline"} 
              size="sm"
              onClick={isEditing ? handleSaveProfile : () => {
                setDisplayName(profile.display_name || '');
                setBio(profile.bio || '');
                setSelectedVibes((profile as any).vibe_board || []);
                setIsEditing(true);
              }}
              className="flex-1 h-8 text-sm font-semibold"
            >
              {isEditing ? "Save changes" : "Edit profile"}
            </Button>
            <Button variant="outline" size="sm" className="flex-1 h-8 text-sm font-semibold">
              Share profile
            </Button>
          </div>
        </div>

        {/* Pending Follow Requests */}
        {pendingRequests.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Follow Requests ({pendingRequests.length})
            </h3>
            <div className="space-y-2">
              {pendingRequests.map((request) => {
                const reqProfile = pendingRequestProfiles.find(p => p.user_id === request.follower_id);
                if (!reqProfile) return null;
                return (
                  <Card key={request.id}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={reqProfile.avatar_url || undefined} />
                        <AvatarFallback>
                          {reqProfile.display_name?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{reqProfile.display_name || 'Unknown'}</p>
                        {reqProfile.bio && (
                          <p className="text-xs text-muted-foreground truncate">{reqProfile.bio}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleAcceptRequest(request.id)}>
                          <UserCheck className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDeclineRequest(request.id)}>
                          <UserX className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Memory Bank - Horizontal Scroll */}
        {pastEvents.length > 0 && (
          <div className="py-4">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Heart className="h-5 w-5" />
              Memory Bank
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none -mx-4 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>
              {pastEvents.map((event) => (
                <div 
                  key={event.id}
                  className="flex-shrink-0 w-32 h-32 rounded-lg bg-muted overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => navigate(`/event/${event.id}`)}
                >
                  {event.image ? (
                    <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Activity Feed */}
        <div className="py-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5" />
            Recent Activity
          </h3>
          <div className="space-y-3">
            {following.slice(0, 3).map((follow) => (
              <div key={follow.id} className="flex items-center gap-3 text-sm">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={follow.following_profile?.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {follow.following_profile?.display_name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {follow.following_profile?.display_name || 'Someone'}
                  </span> is going to an event this weekend
                </p>
              </div>
            ))}
            {following.length === 0 && (
              <p className="text-muted-foreground text-center py-4">
                Follow friends to see their activity!
              </p>
            )}
          </div>
        </div>

        {/* Gallery */}
        <div className="py-4">
          <ProfileGallery boxed={false} title="Gallery" />
        </div>

        {/* Event History */}
        <div className="py-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Clock className="h-5 w-5" />
            Event History
          </h3>
          {eventHistory.length === 0 ? (
            <div className="text-center py-6">
              <Calendar className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No event history yet</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/search')}>
                Discover Events
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {eventHistory
                .sort((a, b) => b.eventDate.getTime() - a.eventDate.getTime())
                .map((event) => (
                <div 
                  key={event.id}
                  className="flex items-center gap-3 p-3 rounded-xl border bg-card cursor-pointer hover:bg-accent transition-colors"
                  onClick={() => navigate(`/event/${event.id}`)}
                >
                  <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                    {event.image ? (
                      <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{event.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{event.date} · {event.time}</p>
                    {event.location && (
                      <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                        <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </div>
                    )}
                  </div>
                  <Badge variant={event.isPastEvent ? "secondary" : "default"} className="text-[10px] flex-shrink-0">
                    {event.isPastEvent ? 'Attended' : event.userStatus}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <FollowersModal 
        isOpen={followersModalOpen} 
        onClose={() => setFollowersModalOpen(false)}
        followers={followers}
        pendingRequests={pendingRequests}
        pendingRequestProfiles={pendingRequestProfiles}
        onAcceptRequest={handleAcceptRequest}
        onDeclineRequest={handleDeclineRequest}
      />
      <FollowingModal 
        isOpen={followingModalOpen} 
        onClose={() => setFollowingModalOpen(false)}
        following={following}
      />


    </div>
  );
}