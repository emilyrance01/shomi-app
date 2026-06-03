import { useState } from 'react';
import { format } from 'date-fns';
import { Clock, MapPin, Users, Heart, Calendar as CalendarIcon, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useUserEvents } from '@/hooks/useUserEvents';
import { getEventImageOverride } from '@/lib/imageOverrides';
import { getCategoryName } from '@/constants/categories';
import { cn } from '@/lib/utils';

interface EventCardProps {
  event: {
    id: string;
    title: string;
    date: string;
    time: string;
    location: string;
    category: string;
    image?: string;
    description: string;
  };
  showDate?: boolean;
  compact?: boolean;
}

const categoryColors = {
  music: 'bg-purple-500/10 text-purple-700 border-purple-200',
  sports: 'bg-blue-500/10 text-blue-700 border-blue-200',
  food: 'bg-orange-500/10 text-orange-700 border-orange-200',
  art: 'bg-pink-500/10 text-pink-700 border-pink-200',
  business: 'bg-green-500/10 text-green-700 border-green-200',
  technology: 'bg-indigo-500/10 text-indigo-700 border-indigo-200',
  default: 'bg-gray-500/10 text-gray-700 border-gray-200'
};

export function EventCard({ event, showDate = true, compact = false }: EventCardProps) {
  const { isGoing, isInterested, addUserEvent, removeUserEvent } = useUserEvents();
  const [addedToCalendar, setAddedToCalendar] = useState(false);
  
  const eventDate = new Date(event.date);
  const isUserGoing = isGoing(event.id);
  const isUserInterested = isInterested(event.id);
  
  const categoryColor = categoryColors[event.category as keyof typeof categoryColors] || categoryColors.default;
  
  const handleRSVP = async (type: 'going' | 'interested') => {
    if (type === 'going') {
      if (isUserGoing) {
        await removeUserEvent(event.id);
      } else {
        await addUserEvent(event.id, 'going');
      }
    } else {
      if (isUserInterested) {
        await removeUserEvent(event.id);
      } else {
        await addUserEvent(event.id, 'interested');
      }
    }
  };

  const handleAddToCalendar = () => {
    // Create calendar event
    const startDate = new Date(`${event.date} ${event.time}`);
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // 2 hours later
    
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.title,
      dates: `${startDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}/${endDate.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
      details: event.description,
      location: event.location
    });
    
    window.open(`https://calendar.google.com/calendar/render?${params}`, '_blank');
    
    setAddedToCalendar(true);
    setTimeout(() => setAddedToCalendar(false), 2000);
  };

  // Mock friends data
  const friendsGoing = Math.floor(Math.random() * 20) + 1;

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
        <img
          src={getEventImageOverride(event.title, event.image || '/placeholder.svg')}
          alt={event.title}
          className="w-12 h-12 rounded-md object-cover"
        />
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm truncate">{event.title}</h4>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {event.time}
          </p>
        </div>
        <Badge className={cn("text-xs", categoryColor)}>
          {getCategoryName(event.category)}
        </Badge>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 animate-fade-in">
      <div className="relative">
        <Link to={`/events/${event.id}`}>
          <img
            src={getEventImageOverride(event.title, event.image || '/placeholder.svg')}
            alt={event.title}
            className="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
          />
        </Link>
        <div className="absolute top-3 right-3">
          <Badge className={cn("text-xs font-medium", categoryColor)}>
            {getCategoryName(event.category)}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-4 space-y-3">
        <div>
          <Link to={`/events/${event.id}`} className="hover:text-primary transition-colors">
            <h3 className="font-semibold text-lg line-clamp-2 mb-1">{event.title}</h3>
          </Link>
          
          <div className="space-y-2 text-sm text-muted-foreground">
            {showDate && (
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                <span>{format(eventDate, 'EEEE, MMM d')}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span>{event.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span className="line-clamp-1">{event.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>{friendsGoing} friends going</span>
            </div>
          </div>
        </div>

        {/* RSVP Controls */}
        <div className="flex items-center gap-2">
          <Button
            variant={isUserGoing ? "default" : "outline"}
            size="sm"
            onClick={() => handleRSVP('going')}
            className={cn(
              "flex-1 transition-all duration-200",
              isUserGoing && "bg-green-600 hover:bg-green-700"
            )}
          >
            {isUserGoing ? <Check className="h-4 w-4 mr-1" /> : null}
            Going
          </Button>
          
          <Button
            variant={isUserInterested ? "default" : "outline"}
            size="sm"
            onClick={() => handleRSVP('interested')}
            className={cn(
              "flex-1 transition-all duration-200",
              isUserInterested && "bg-yellow-600 hover:bg-yellow-700"
            )}
          >
            <Heart className={cn("h-4 w-4 mr-1", isUserInterested && "fill-current")} />
            Interested
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleAddToCalendar}
            className={cn(
              "transition-all duration-200",
              addedToCalendar && "bg-green-100 text-green-700"
            )}
          >
            {addedToCalendar ? (
              <Check className="h-4 w-4" />
            ) : (
              <CalendarIcon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}