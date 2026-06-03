import { useState } from 'react';
import { Heart, Calendar, Star, Share2, MoreHorizontal, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useToast } from '@/hooks/use-toast';

interface EventInteractionPanelProps {
  eventId: string;
  eventTitle: string;
  className?: string;
}

export function EventInteractionPanel({ eventId, eventTitle, className }: EventInteractionPanelProps) {
  const { isGoing, isLiked, isInterested, addUserEvent, removeUserEvent } = useUserEvents();
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const { toast } = useToast();

  const userIsGoing = isGoing(eventId);
  const userLiked = isLiked(eventId);
  const userInterested = isInterested(eventId);
  const hasInteraction = userIsGoing || userLiked || userInterested;

  const handleToggleGoing = async () => {
    if (userIsGoing) {
      const result = await removeUserEvent(eventId);
      if (result.error) {
        toast({
          title: "Error",
          description: "Failed to update event status",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Event removed",
          description: "Removed from your events"
        });
      }
    } else {
      const result = await addUserEvent(eventId, 'going');
      if (result.error) {
        toast({
          title: "Error", 
          description: "Failed to add event",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Event added",
          description: "Added to your calendar"
        });
      }
    }
  };

  const handleToggleLike = async () => {
    if (userLiked) {
      const result = await removeUserEvent(eventId);
      if (result.error) {
        toast({
          title: "Error",
          description: "Failed to update event status",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Event unsaved",
          description: "Removed from saved events"
        });
      }
    } else {
      const result = await addUserEvent(eventId, 'liked');
      if (result.error) {
        toast({
          title: "Error",
          description: "Failed to save event",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Event saved",
          description: "Added to your saved events"
        });
      }
    }
  };

  const handleToggleInterested = async () => {
    if (userInterested) {
      const result = await removeUserEvent(eventId);
      if (result.error) {
        toast({
          title: "Error",
          description: "Failed to update event status",
          variant: "destructive"
        });
      }
    } else {
      const result = await addUserEvent(eventId, 'interested');
      if (result.error) {
        toast({
          title: "Error",
          description: "Failed to mark as interested",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Marked as interested",
          description: "We'll keep you updated about this event"
        });
      }
    }
  };

  const handleRemoveFromHistory = async () => {
    const result = await removeUserEvent(eventId);
    if (result.error) {
      toast({
        title: "Error",
        description: "Failed to remove event from history",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Event removed",
        description: "Removed from your event history"
      });
    }
    setShowRemoveDialog(false);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: eventTitle,
          url: window.location.href
        });
      } catch (err) {
        // User cancelled sharing
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link copied",
          description: "Event link copied to clipboard"
        });
      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to copy link",
          variant: "destructive"
        });
      }
    }
  };

  const getCurrentStatus = () => {
    if (userIsGoing) return { label: "Going", variant: "default" as const };
    if (userInterested) return { label: "Interested", variant: "secondary" as const };
    if (userLiked) return { label: "Saved", variant: "outline" as const };
    return null;
  };

  const status = getCurrentStatus();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Status Badge */}
      {status && (
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
      )}

      {/* Main Action Buttons */}
      <div className="flex items-center gap-1">
        <Button
          variant={userIsGoing ? "default" : "outline"}
          size="sm"
          onClick={handleToggleGoing}
          className="flex items-center gap-1"
        >
          <Calendar className="h-4 w-4" />
          {userIsGoing ? "Going" : "Join"}
        </Button>

        <Button
          variant={userLiked ? "default" : "outline"}
          size="sm"
          onClick={handleToggleLike}
          className="flex items-center gap-1"
        >
          <Heart className={`h-4 w-4 ${userLiked ? 'fill-current' : ''}`} />
          {userLiked ? "Saved" : "Save"}
        </Button>

        <Button
          variant={userInterested ? "secondary" : "outline"}
          size="sm"
          onClick={handleToggleInterested}
          className="flex items-center gap-1"
        >
          <Star className={`h-4 w-4 ${userInterested ? 'fill-current' : ''}`} />
          {userInterested ? "Interested" : "Maybe"}
        </Button>
      </div>

      {/* More Actions Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={handleShare}>
            <Share2 className="h-4 w-4 mr-2" />
            Share Event
          </DropdownMenuItem>
          
          {hasInteraction && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setShowRemoveDialog(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove from History
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Remove Confirmation Dialog */}
      <Dialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove from Event History?</DialogTitle>
            <DialogDescription>
              This will remove "{eventTitle}" from your event history. You can always add it back later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleRemoveFromHistory}>
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}