import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Bell, Clock, MapPin, Ticket, UserCheck, UserX, MessageSquare, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface PendingFollowRequest {
  id: string;
  follower_id: string;
  follower_name: string;
  follower_avatar?: string;
  created_at: string;
}

function TypeIcon({ type }: { type: string }) {
  const cls = "h-4 w-4 text-primary";
  switch (type) {
    case "event_reminder":
    case "time_change":
      return <Clock className={cls} />;
    case "event_update":
    case "venue_change":
      return <MapPin className={cls} />;
    case "tickets":
      return <Ticket className={cls} />;
    case "follow_request":
      return <UserPlus className={cls} />;
    case "invite_response":
    case "event_invitation":
      return <UserCheck className={cls} />;
    case "message":
      return <MessageSquare className={cls} />;
    default:
      return <Bell className={cls} />;
  }
}

export default function NotificationsPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [pendingRequests, setPendingRequests] = useState<PendingFollowRequest[]>([]);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchPendingRequests();

    const channel = supabase
      .channel('follow-requests-panel')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_follows',
        filter: `following_id=eq.${user.id}`
      }, () => fetchPendingRequests())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const fetchPendingRequests = async () => {
    if (!user) return;
    const { data: follows } = await supabase
      .from('user_follows')
      .select('id, follower_id, created_at')
      .eq('following_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (!follows || follows.length === 0) { setPendingRequests([]); return; }

    const followerIds = follows.map(f => f.follower_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url')
      .in('user_id', followerIds);

    const profileMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p]));
    setPendingRequests(follows.map(f => ({
      id: f.id,
      follower_id: f.follower_id,
      follower_name: profileMap[f.follower_id]?.display_name || 'Someone',
      follower_avatar: profileMap[f.follower_id]?.avatar_url || undefined,
      created_at: f.created_at,
    })));
  };

  const handleAccept = async (requestId: string) => {
    setRespondingTo(requestId);
    try {
      await supabase.from('user_follows').update({ status: 'accepted' }).eq('id', requestId);
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
      toast({ title: "Accepted", description: "Follow request accepted!" });
    } catch {
      toast({ title: "Error", description: "Failed to accept", variant: "destructive" });
    } finally { setRespondingTo(null); }
  };

  const handleDecline = async (requestId: string) => {
    setRespondingTo(requestId);
    try {
      await supabase.from('user_follows').delete().eq('id', requestId);
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
      toast({ title: "Declined", description: "Follow request declined." });
    } catch {
      toast({ title: "Error", description: "Failed to decline", variant: "destructive" });
    } finally { setRespondingTo(null); }
  };

  const totalBadge = unreadCount + pendingRequests.length;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          aria-label="Notifications"
          className="relative flex items-center justify-center h-10 w-10 rounded-xl bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
        >
          <Bell className="h-5 w-5" />
          {totalBadge > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-medium shadow ring-2 ring-background">
              {totalBadge > 99 ? '99+' : totalBadge}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[92%] sm:w-[420px] p-0">
        <SheetHeader className="p-4 border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/60">
          <SheetTitle className="flex items-center justify-between">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllAsRead} className="text-xs">
                Mark all read
              </Button>
            )}
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-64px)]">
          <div className="p-3 space-y-2">
            {/* Pending Follow Requests Section */}
            {pendingRequests.length > 0 && (
              <>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
                  Follow Requests ({pendingRequests.length})
                </h3>
                {pendingRequests.map(req => (
                  <article key={req.id} className="rounded-lg border bg-card p-3 shadow-sm ring-1 ring-green-500/20">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                        {req.follower_avatar ? (
                          <img src={req.follower_avatar} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <UserPlus className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{req.follower_name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatDistanceToNow(new Date(req.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          className="h-7 gap-1 text-xs"
                          disabled={respondingTo === req.id}
                          onClick={() => handleAccept(req.id)}
                        >
                          <UserCheck className="h-3 w-3" /> Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          disabled={respondingTo === req.id}
                          onClick={() => handleDecline(req.id)}
                        >
                          <UserX className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
                <Separator className="my-2" />
              </>
            )}

            {/* Regular Notifications */}
            {notifications.length === 0 && pendingRequests.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No notifications yet
              </div>
            ) : (
              notifications.map((n) => (
                <article
                  key={n.id}
                  className={cn(
                    "rounded-lg border bg-card p-3 shadow-sm cursor-pointer hover:bg-muted/30 transition-colors",
                    !n.read && "ring-1 ring-primary/20"
                  )}
                  onClick={() => {
                    if (!n.read) markAsRead(n.id);
                    if (n.action_url) navigate(n.action_url);
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <TypeIcon type={n.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium leading-snug flex-1">{n.title}</h4>
                        {!n.read && <div className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                      <span className="text-[10px] text-muted-foreground mt-1 block">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </article>
              ))
            )}

            <Separator className="my-2" />
            <div className="p-3 text-center text-xs text-muted-foreground">
              You'll receive updates for events you follow and invites.
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
