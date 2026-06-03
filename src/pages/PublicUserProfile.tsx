import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Music, Coffee, Gamepad2, MapPin, Heart, Activity, Edit3, Calendar, MessageSquare, UserCheck, UserX } from "lucide-react";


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

export default function PublicUserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followStatus, setFollowStatus] = useState<'none' | 'pending' | 'accepted'>('none');
  const [incomingRequestId, setIncomingRequestId] = useState<string | null>(null);
  const [followActionLoading, setFollowActionLoading] = useState(false);

  // Redirect to own profile if viewing self
  useEffect(() => {
    if (user && userId === user.id) {
      navigate('/profile', { replace: true });
    }
  }, [user, userId, navigate]);

  useEffect(() => {
    if (!userId) return;
    fetchProfile();
    fetchCounts();
    if (user) fetchFollowStatus();
  }, [userId, user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId!)
        .single();
      if (error) throw error;
      setProfile(data);
    } catch {
      toast({ title: "Error", description: "User not found", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchCounts = async () => {
    const [{ count: fc }, { count: fg }] = await Promise.all([
      supabase.from('user_follows').select('*', { count: 'exact', head: true }).eq('following_id', userId!).eq('status', 'accepted'),
      supabase.from('user_follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId!).eq('status', 'accepted'),
    ]);
    setFollowersCount(fc || 0);
    setFollowingCount(fg || 0);
  };

  const fetchFollowStatus = async () => {
    if (!user) return;
    // Check if I follow them
    const { data } = await supabase
      .from('user_follows')
      .select('status')
      .eq('follower_id', user.id)
      .eq('following_id', userId!)
      .maybeSingle();
    setFollowStatus((data?.status as any) || 'none');

    // Check if they have requested to follow me
    const { data: incoming } = await supabase
      .from('user_follows')
      .select('id, status')
      .eq('follower_id', userId!)
      .eq('following_id', user.id)
      .eq('status', 'pending')
      .maybeSingle();
    setIncomingRequestId(incoming?.id || null);
  };

  const handleFollowToggle = async () => {
    if (!user) { navigate('/auth'); return; }
    setFollowActionLoading(true);
    try {
      if (followStatus === 'none') {
        await supabase.from('user_follows').insert({ follower_id: user.id, following_id: userId!, status: 'pending' });
        setFollowStatus('pending');
        toast({ title: "Request sent!" });
      } else {
        await supabase.from('user_follows').delete().eq('follower_id', user.id).eq('following_id', userId!);
        setFollowStatus('none');
        toast({ title: followStatus === 'accepted' ? "Unfollowed" : "Request cancelled" });
        fetchCounts();
      }
    } catch {
      toast({ title: "Error", description: "Action failed", variant: "destructive" });
    } finally {
      setFollowActionLoading(false);
    }
  };

  const handleMessage = () => {
    if (followStatus === 'accepted') {
      navigate('/messages');
    }
  };

  const handleAcceptIncoming = async () => {
    if (!incomingRequestId) return;
    setFollowActionLoading(true);
    try {
      await supabase.from('user_follows').update({ status: 'accepted' }).eq('id', incomingRequestId);
      setIncomingRequestId(null);
      toast({ title: "Accepted", description: "Follow request accepted!" });
      fetchCounts();
    } catch {
      toast({ title: "Error", description: "Failed to accept request", variant: "destructive" });
    } finally {
      setFollowActionLoading(false);
    }
  };

  const handleDeclineIncoming = async () => {
    if (!incomingRequestId) return;
    setFollowActionLoading(true);
    try {
      await supabase.from('user_follows').delete().eq('id', incomingRequestId);
      setIncomingRequestId(null);
      toast({ title: "Declined", description: "Follow request declined." });
    } catch {
      toast({ title: "Error", description: "Failed to decline request", variant: "destructive" });
    } finally {
      setFollowActionLoading(false);
    }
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
          <h2 className="text-xl font-semibold mb-2">User not found</h2>
          <Button variant="outline" onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {/* Profile Header */}
        <div className="flex flex-col items-center mb-6">
          <Avatar className="h-20 w-20 mb-3">
            <AvatarImage src={profile.avatar_url || undefined} />
            <AvatarFallback className="text-2xl font-semibold">
              {profile.display_name?.charAt(0).toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          <h1 className="text-xl font-bold">{profile.display_name || 'User'}</h1>
          {profile.location && (
            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
              <MapPin className="h-3 w-3" /> {profile.location}
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="flex justify-center gap-8 mb-6">
          <div className="text-center">
            <div className="text-xl font-bold">{followersCount}</div>
            <div className="text-sm text-muted-foreground">Followers</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold">{followingCount}</div>
            <div className="text-sm text-muted-foreground">Following</div>
          </div>
        </div>

        {/* Incoming Follow Request Banner */}
        {user && user.id !== userId && incomingRequestId && (
          <div className="flex items-center gap-3 p-3 rounded-lg border border-green-500/30 bg-green-500/10 mb-4">
            <div className="flex-1">
              <p className="text-sm font-medium">Wants to follow you</p>
              <p className="text-xs text-muted-foreground">Accept to become friends</p>
            </div>
            <Button size="sm" className="gap-1" onClick={handleAcceptIncoming} disabled={followActionLoading}>
              <UserCheck className="h-3.5 w-3.5" /> Accept
            </Button>
            <Button size="sm" variant="outline" onClick={handleDeclineIncoming} disabled={followActionLoading}>
              <UserX className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {/* Follow / Message Buttons */}
        {user && user.id !== userId && (
          <div className="flex gap-2 mb-6">
            <Button
              onClick={handleFollowToggle}
              disabled={followActionLoading}
              variant={followStatus === 'accepted' ? 'outline' : followStatus === 'pending' ? 'secondary' : 'default'}
              className="flex-1"
            >
              {followStatus === 'accepted' ? 'Following' : followStatus === 'pending' ? 'Requested' : 'Follow'}
            </Button>
            {followStatus === 'accepted' && (
              <Button variant="outline" className="flex-1 gap-2" onClick={handleMessage}>
                <MessageSquare className="h-4 w-4" /> Message
              </Button>
            )}
          </div>
        )}

        {/* Bio */}
        {profile.bio && (
          <p className="text-sm text-center text-muted-foreground mb-6">{profile.bio}</p>
        )}

      </div>


    </div>
  );
}