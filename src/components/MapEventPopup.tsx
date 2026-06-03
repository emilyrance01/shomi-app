import { useState } from 'react';
import { X, Calendar, MapPin, Clock, Heart, Share2, Copy, MessageCircle, Link2, Users, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Event } from './EventCard';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface MapEventPopupProps {
  event: Event | null;
  open: boolean;
  onClose: () => void;
}

export function MapEventPopup({ event, open, onClose }: MapEventPopupProps) {
  const { isGoing, isLiked, addUserEvent, removeUserEvent } = useUserEvents();
  const { toast } = useToast();
  const [showShareOptions, setShowShareOptions] = useState(false);

  if (!event) return null;

  const userIsGoing = isGoing(event.id);
  const userSaved = isLiked(event.id);
  const isVirtual = (event as any).is_virtual;
  const virtualUrl = (event as any).virtual_url;
  const attendeeCount = event.attendees?.length || 0;
  const spotsLeft = event.maxAttendees - attendeeCount;

  const handleToggleGoing = async () => {
    if (userIsGoing) {
      await removeUserEvent(event.id);
      toast({ title: 'Removed', description: "You're no longer going" });
    } else {
      await addUserEvent(event.id, 'going');
      toast({ title: "You're going! 🎉", description: `Added ${event.title} to your events` });
    }
  };

  const handleToggleSave = async () => {
    if (userSaved) {
      await removeUserEvent(event.id);
      toast({ title: 'Unsaved', description: 'Removed from saved events' });
    } else {
      await addUserEvent(event.id, 'liked');
      toast({ title: 'Saved! ❤️', description: 'Added to your saved events' });
    }
  };

  const handleCopyLink = async () => {
    const eventUrl = `${window.location.origin}/event/${event.id}`;
    try {
      await navigator.clipboard.writeText(eventUrl);
      toast({ title: 'Link copied! 🔗', description: 'Share this link with friends outside Shomi' });
    } catch {
      toast({ title: 'Error', description: 'Could not copy link', variant: 'destructive' });
    }
  };

  const handleShareInMessenger = () => {
    // Navigate to messages with pre-filled event share
    window.location.href = `/messages?share=${encodeURIComponent(event.id)}&title=${encodeURIComponent(event.title)}`;
  };

  const handleInviteLink = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: 'Sign in required', description: 'Please sign in to create invite links', variant: 'destructive' });
        return;
      }

      const { data: existing } = await supabase
        .from('event_invite_links')
        .select('token')
        .eq('event_id', event.id)
        .eq('created_by', user.id)
        .maybeSingle();

      let token = existing?.token;
      if (!token) {
        const { data: newLink, error } = await supabase
          .from('event_invite_links')
          .insert({ event_id: event.id, created_by: user.id })
          .select('token')
          .single();
        if (error) throw error;
        token = newLink.token;
      }

      const inviteUrl = `${window.location.origin}/invite/${token}`;

      if (navigator.share) {
        await navigator.share({
          title: `Join me at ${event.title}!`,
          text: `You're invited to ${event.title} on Shomi!`,
          url: inviteUrl,
        });
      } else {
        await navigator.clipboard.writeText(inviteUrl);
        toast({ title: 'Invite link copied! 🔗', description: 'Share with friends not on Shomi yet' });
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        toast({ title: 'Error', description: 'Could not create invite link', variant: 'destructive' });
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden rounded-2xl max-h-[85vh] overflow-y-auto">
        {/* Hero Image */}
        <div className="relative">
          <img
            src={event.image}
            alt={event.title}
            className="w-full h-44 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/40 text-white hover:bg-black/60"
          >
            <X className="h-4 w-4" />
          </Button>

          {/* Category + Virtual badge */}
          <div className="absolute bottom-3 left-3 flex gap-2">
            <Badge className="bg-primary/90 text-primary-foreground backdrop-blur-sm">
              {event.category}
            </Badge>
            {isVirtual && (
              <Badge className="bg-accent/90 text-accent-foreground backdrop-blur-sm">
                <Video className="h-3 w-3 mr-1" />
                Virtual
              </Badge>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Title */}
          <h2 className="text-xl font-bold text-foreground leading-tight">{event.title}</h2>

          {/* Quick Info */}
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary shrink-0" />
              <span>{event.date} • {event.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              <span className="truncate">{event.location}</span>
            </div>
            {attendeeCount > 0 && (
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary shrink-0" />
                <span>{attendeeCount} going{spotsLeft > 0 ? ` • ${spotsLeft} spots left` : ''}</span>
              </div>
            )}
          </div>

          {/* Host */}
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
            <Avatar className="h-9 w-9">
              <AvatarImage src={event.host.avatar} alt={event.host.name} />
              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                {event.host.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium text-foreground">{event.host.name}</p>
              <p className="text-xs text-muted-foreground">Host</p>
            </div>
          </div>

          {/* Description preview */}
          {event.description && (
            <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
              {event.description}
            </p>
          )}

          {event.price && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-sm">{event.price}</Badge>
            </div>
          )}

          <Separator />

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleToggleGoing}
              variant={userIsGoing ? 'default' : 'outline'}
              className={`flex-1 ${userIsGoing ? 'bg-primary text-primary-foreground' : 'border-primary text-primary hover:bg-primary hover:text-primary-foreground'}`}
              size="lg"
            >
              <Calendar className="h-4 w-4 mr-2" />
              {userIsGoing ? "Going ✓" : "Going"}
            </Button>
            <Button
              onClick={handleToggleSave}
              variant={userSaved ? 'default' : 'outline'}
              className={`flex-1 ${userSaved ? 'bg-accent text-accent-foreground' : 'border-accent text-accent hover:bg-accent hover:text-accent-foreground'}`}
              size="lg"
            >
              <Heart className={`h-4 w-4 mr-2 ${userSaved ? 'fill-current' : ''}`} />
              {userSaved ? "Saved ✓" : "Save"}
            </Button>
          </div>

          {/* Share Options */}
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowShareOptions(!showShareOptions)}
              className="w-full text-muted-foreground hover:text-foreground"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share with friends
            </Button>

            {showShareOptions && (
              <div className="grid grid-cols-1 gap-2 p-3 bg-muted/20 rounded-xl animate-in slide-in-from-top-2 duration-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleShareInMessenger}
                  className="justify-start"
                >
                  <MessageCircle className="h-4 w-4 mr-2 text-primary" />
                  Share in Shomi Messenger
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleInviteLink}
                  className="justify-start"
                >
                  <Link2 className="h-4 w-4 mr-2 text-primary" />
                  Create invite link
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="justify-start"
                >
                  <Copy className="h-4 w-4 mr-2 text-primary" />
                  Copy event link
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
