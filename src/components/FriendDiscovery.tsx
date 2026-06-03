import { useState, useEffect } from 'react';
import { Search, MapPin, Users, Heart, Star, UserPlus, UserCheck, UserX, Sparkles, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFriendDiscovery, FriendSuggestion } from '@/hooks/useFriendDiscovery';
import { getCategoryName } from '@/constants/categories';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface FriendDiscoveryProps {
  onClose: () => void;
}

export function FriendDiscovery({ onClose }: FriendDiscoveryProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('suggestions');
  const { 
    suggestions, 
    nearbyUsers, 
    loading, 
    fetchNearbyUsers, 
    followUser, 
    unfollowUser 
  } = useFriendDiscovery();

  // Track follow statuses: user_id -> { status, followId, direction }
  const [followStatuses, setFollowStatuses] = useState<Record<string, { status: string; followId: string; direction: 'outgoing' | 'incoming' }>>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchStatuses = async () => {
      // Get all outgoing follow relationships
      const { data: outgoing } = await supabase
        .from('user_follows')
        .select('id, following_id, status')
        .eq('follower_id', user.id);

      // Get all incoming pending requests
      const { data: incoming } = await supabase
        .from('user_follows')
        .select('id, follower_id, status')
        .eq('following_id', user.id)
        .eq('status', 'pending');

      const statuses: Record<string, { status: string; followId: string; direction: 'outgoing' | 'incoming' }> = {};
      (outgoing || []).forEach(f => {
        statuses[f.following_id] = { status: f.status, followId: f.id, direction: 'outgoing' };
      });
      // Incoming requests take priority display
      (incoming || []).forEach(f => {
        if (!statuses[f.follower_id] || statuses[f.follower_id].status !== 'accepted') {
          statuses[f.follower_id] = { status: 'incoming_pending', followId: f.id, direction: 'incoming' };
        }
      });
      setFollowStatuses(statuses);
    };
    fetchStatuses();
  }, [user]);

  const handleAccept = async (userId: string, followId: string) => {
    setActionLoading(userId);
    try {
      await supabase.from('user_follows').update({ status: 'accepted' }).eq('id', followId);
      setFollowStatuses(prev => ({ ...prev, [userId]: { ...prev[userId], status: 'accepted' } }));
      toast({ title: "Accepted", description: "Follow request accepted!" });
    } catch {
      toast({ title: "Error", description: "Failed to accept", variant: "destructive" });
    } finally { setActionLoading(null); }
  };

  const handleDecline = async (userId: string, followId: string) => {
    setActionLoading(userId);
    try {
      await supabase.from('user_follows').delete().eq('id', followId);
      setFollowStatuses(prev => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
      toast({ title: "Declined", description: "Follow request declined." });
    } catch {
      toast({ title: "Error", description: "Failed to decline", variant: "destructive" });
    } finally { setActionLoading(null); }
  };

  const handleLocationAccess = async () => {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });
      
      await fetchNearbyUsers(position.coords.latitude, position.coords.longitude);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const filteredSuggestions = suggestions.filter(user =>
    user.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.bio?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.interests.some(interest => 
      interest.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const filteredNearbyUsers = nearbyUsers.filter(user =>
    user.display_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderUserCard = (user: FriendSuggestion) => {
    const fStatus = followStatuses[user.user_id];
    const isIncomingPending = fStatus?.status === 'incoming_pending';
    const isOutgoingPending = fStatus?.status === 'pending' && fStatus?.direction === 'outgoing';
    const isAccepted = fStatus?.status === 'accepted' || user.is_following;

    return (
      <Card key={user.id} className="overflow-hidden">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="cursor-pointer" onClick={() => { onClose(); navigate(`/profile/${user.user_id}`); }}>
              <Avatar className="h-12 w-12">
                <AvatarImage src={user.avatar_url} />
                <AvatarFallback>
                  {user.display_name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold truncate cursor-pointer hover:underline" onClick={() => { onClose(); navigate(`/profile/${user.user_id}`); }}>{user.display_name}</h3>
                
                {isIncomingPending ? (
                  <div className="flex gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      className="gap-1"
                      disabled={actionLoading === user.user_id}
                      onClick={() => handleAccept(user.user_id, fStatus.followId)}
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionLoading === user.user_id}
                      onClick={() => handleDecline(user.user_id, fStatus.followId)}
                    >
                      <UserX className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : isOutgoingPending ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => unfollowUser(user.user_id)}
                    className="shrink-0 gap-1"
                  >
                    <Clock className="h-4 w-4" />
                    Requested
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={isAccepted ? "secondary" : "default"}
                    onClick={() => isAccepted ? unfollowUser(user.user_id) : followUser(user.user_id)}
                    className="shrink-0"
                  >
                    {isAccepted ? (
                      <>
                        <UserCheck className="h-4 w-4 mr-1" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-1" />
                        Follow
                      </>
                    )}
                  </Button>
                )}
              </div>
              
              {user.bio && (
                <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                  {user.bio}
                </p>
              )}
              
              {user.location && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <MapPin className="h-3 w-3" />
                  {user.location}
                </div>
              )}
              
              {/* Interests */}
              {user.interests.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {user.interests.slice(0, 3).map((interest) => (
                    <Badge key={interest} variant="secondary" className="text-xs">
                      {getCategoryName(interest)}
                    </Badge>
                  ))}
                  {user.interests.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{user.interests.length - 3}
                    </Badge>
                  )}
                </div>
              )}
              
              {/* Connection indicators */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                {user.mutual_friends_count > 0 && (
                  <div className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {user.mutual_friends_count} mutual friend{user.mutual_friends_count !== 1 ? 's' : ''}
                  </div>
                )}
                {user.mutual_events_count > 0 && (
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3" />
                    {user.mutual_events_count} mutual event{user.mutual_events_count !== 1 ? 's' : ''}
                  </div>
                )}
                {user.compatibility_score > 0.7 && (
                  <div className="flex items-center gap-1 text-primary">
                    <Sparkles className="h-3 w-3" />
                    Great match
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50">
      <div className="container max-w-2xl mx-auto p-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Discover People</h1>
          <Button variant="ghost" onClick={onClose}>
            ✕
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, interests, or bio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="suggestions">For You</TabsTrigger>
            <TabsTrigger value="nearby">Nearby</TabsTrigger>
          </TabsList>

          <TabsContent value="suggestions" className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Finding amazing people for you...</p>
                </div>
              </div>
            ) : filteredSuggestions.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No suggestions found</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? 'Try adjusting your search' : 'Add more interests to your profile to get better suggestions'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSuggestions.map(renderUserCard)}
              </div>
            )}
          </TabsContent>

          <TabsContent value="nearby" className="flex-1 overflow-y-auto">
            {nearbyUsers.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Find people nearby</h3>
                <p className="text-muted-foreground mb-4">
                  Allow location access to discover people in your area
                </p>
                <Button onClick={handleLocationAccess}>
                  <MapPin className="h-4 w-4 mr-2" />
                  Enable Location
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNearbyUsers.map(renderUserCard)}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}