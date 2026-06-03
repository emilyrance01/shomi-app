import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, PartyPopper } from 'lucide-react';

const EventInvite = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [inviteData, setInviteData] = useState<any>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      // Fetch invite link
      const { data, error } = await supabase
        .from('event_invite_links')
        .select('*')
        .eq('token', token)
        .maybeSingle();

      if (error || !data) {
        setLoading(false);
        return;
      }

      // Check expiry
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setInviteData(null);
        setLoading(false);
        return;
      }

      // Check max uses
      if (data.max_uses && data.use_count >= data.max_uses) {
        setInviteData(null);
        setLoading(false);
        return;
      }

      setInviteData(data);

      // Try to get event title from user_created_events or hosted_events
      const { data: uce } = await supabase
        .from('user_created_events')
        .select('title')
        .eq('event_id', data.event_id)
        .maybeSingle();
      
      if (uce?.title) {
        setEventTitle(uce.title);
      } else {
        const { data: he } = await supabase
          .from('hosted_events')
          .select('title')
          .eq('event_id', data.event_id)
          .maybeSingle();
        if (he?.title) setEventTitle(he.title);
      }

      setLoading(false);
    })();
  }, [token]);

  // If user is already logged in, auto-claim and redirect
  useEffect(() => {
    if (user && inviteData && !claiming) {
      claimInvite();
    }
  }, [user, inviteData]);

  const claimInvite = async () => {
    if (!user || !inviteData) return;
    setClaiming(true);
    try {
      // Add to event_attendees
      await supabase.from('event_attendees').upsert({
        event_id: inviteData.event_id,
        user_id: user.id,
        status: 'going',
      }, { onConflict: 'event_id,user_id' });

      // Record the claim
      await supabase.from('event_invite_claims').insert({
        token: inviteData.token,
        user_id: user.id,
      });

      toast({
        title: "You're in! 🎉",
        description: `You've joined ${eventTitle || 'the event'}`,
      });

      navigate(`/event/${inviteData.event_id}`);
    } catch {
      toast({ title: 'Error', description: 'Could not join event', variant: 'destructive' });
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!inviteData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <CardTitle>Invite Expired or Invalid</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">This invite link is no longer valid.</p>
            <Button onClick={() => navigate('/')}>Go to Shomi</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not logged in — prompt to sign up
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center">
        <CardHeader>
          <div className="mx-auto mb-2">
            <PartyPopper className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl">You're Invited!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {eventTitle && (
            <p className="text-lg font-semibold">{eventTitle}</p>
          )}
          <p className="text-muted-foreground">
            Create a free Shomi account to join this event and discover more things to do.
          </p>
          <div className="space-y-2">
            <Button 
              className="w-full" 
              onClick={() => {
                // Store token in localStorage so Auth page can pick it up after signup
                localStorage.setItem('pending_invite_token', token || '');
                navigate('/auth?mode=signup');
              }}
            >
              Sign Up to Join
            </Button>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => {
                localStorage.setItem('pending_invite_token', token || '');
                navigate('/auth');
              }}
            >
              I already have an account
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EventInvite;
