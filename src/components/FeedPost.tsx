import { useState } from "react";
import { Heart, MessageCircle, Share2, Bookmark, MapPin, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Event } from "@/components/EventCard";
import { Link } from "react-router-dom";

interface FeedPostProps {
  event: Event;
}

export function FeedPost({ event }: FeedPostProps) {
  const [liked, setLiked] = useState(false);

  const imgSrc = event.image && event.image.length > 0 ? event.image : undefined;

  return (
    <Card className="border-0 rounded-none shadow-none">
      <Link to={`/events/${event.id}`} className="px-4 py-3 flex items-center gap-3 hover:bg-muted/20 transition-colors">
        <Avatar className="h-9 w-9">
          <AvatarImage src={event.host.avatar} alt={event.host.name} />
          <AvatarFallback className="bg-primary text-primary-foreground">
            {event.host.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{event.title}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{event.location}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{event.date}</span>
          </div>
        </div>
      </Link>

      <Link to={`/events/${event.id}`} className="w-full aspect-[4/3] bg-muted block">
        {imgSrc && (
          <img src={imgSrc} alt={`${event.title} cover image`} className="w-full h-full object-cover" loading="lazy" />
        )}
      </Link>

      <CardContent className="px-4 py-3">
        <div className="flex items-center gap-4 text-foreground">
          <button className={`transition-colors ${liked ? 'text-primary' : ''}`} aria-label="Like" onClick={() => setLiked(v => !v)}>
            <Heart className={`h-6 w-6 ${liked ? 'fill-current' : ''}`} />
          </button>
          <button aria-label="Comment">
            <MessageCircle className="h-6 w-6" />
          </button>
          <button aria-label="Share">
            <Share2 className="h-6 w-6" />
          </button>
          <div className="ml-auto">
            <button aria-label="Save">
              <Bookmark className="h-6 w-6" />
            </button>
          </div>
        </div>

        <p className="mt-2 text-sm"><span className="font-medium">{event.attendees.length} attending</span> • {event.description}</p>
      </CardContent>
    </Card>
  );
}
