import { Calendar, MapPin, Users, Heart, UserPlus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { RecommendationBadge } from '@/components/RecommendationBadge';

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  attendees: { id: string; name: string; avatar?: string }[];
  maxAttendees: number;
  image: string;
  price?: string;
  host: { name: string; avatar?: string };
  latitude?: number;
  longitude?: number;
}

interface EventCardProps {
  event: Event;
  onGoingClick: (eventId: string, e?: React.MouseEvent) => void;
  onGoingWithClick: (eventId: string, eventTitle: string, e?: React.MouseEvent) => void;
  onLikeClick: (eventId: string, e?: React.MouseEvent) => void;
  isGoing?: boolean;
  isLiked?: boolean;
  recommendationReasons?: string[];
}

export function EventCard({ event, onGoingClick, onGoingWithClick, onLikeClick, isGoing = false, isLiked = false, recommendationReasons = [] }: EventCardProps) {
  const attendeeCount = event.attendees.length;
  const spotsLeft = event.maxAttendees - attendeeCount;

  return (
    <Card className="group overflow-hidden bg-card shadow-card hover:shadow-hover transition-all duration-300 border rounded-lg">
      <div className="relative">
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-t-lg bg-muted">
          <img
            src={event.image || '/placeholder.svg'}
            alt={`${event.title} cover image`}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            <Badge variant="secondary" className="bg-white/90 text-foreground">
              {event.category}
            </Badge>
            <RecommendationBadge reasons={recommendationReasons} />
          </div>
          <div className="absolute top-4 right-4">
            <Button
              size="icon"
              variant="ghost"
              className={`h-8 w-8 transition-all duration-300 ${
                isLiked 
                  ? 'bg-pink-100 hover:bg-pink-200 text-pink-600' 
                  : 'bg-white/90 hover:bg-white text-foreground'
              }`}
              onClick={(e) => onLikeClick(event.id, e)}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            </Button>
          </div>
          <div className="absolute bottom-4 left-4 text-white">
            <div className="flex items-center space-x-2 text-sm">
              <Calendar className="h-4 w-4" />
              <span>{event.date}</span>
              <span>•</span>
              <span>{event.time}</span>
            </div>
          </div>
        </div>
      </div>
      
      <CardContent className="p-4 space-y-4">
        <div>
          <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
            {event.title}
          </h3>
          <p className="text-muted-foreground text-sm line-clamp-2 mt-1">
            {event.description}
          </p>
        </div>

        <div className="flex items-center space-x-2 text-muted-foreground text-sm">
          <MapPin className="h-4 w-4" />
          <span>{event.location}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <div className="flex -space-x-2">
              {event.attendees.slice(0, 3).map((attendee, index) => (
                <Avatar key={attendee.id} className="h-6 w-6 border-2 border-card">
                  <AvatarImage src={attendee.avatar} alt={attendee.name} />
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                    {attendee.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              ))}
            </div>
            <span className="text-sm text-muted-foreground">
              {attendeeCount} going
            </span>
          </div>
          
          {event.price && (
            <div className="text-sm font-medium text-foreground">
              {event.price}
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            onClick={(e) => onGoingClick(event.id, e)}
            className={`flex-1 transition-all duration-300 ${
              isGoing 
                ? 'bg-accent hover:bg-accent/90' 
                : 'bg-gradient-primary hover:shadow-glow'
            }`}
            size="sm"
          >
            <Calendar className="h-4 w-4 mr-1" />
            {isGoing ? 'Going' : 'Going'}
          </Button>
          
          <Button
            onClick={(e) => onGoingWithClick(event.id, event.title, e)}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <UserPlus className="h-4 w-4 mr-1" />
            Going with
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}