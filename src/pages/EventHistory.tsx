import { useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserEvents } from '@/hooks/useUserEvents';
import { sampleEvents } from '@/data/sampleEvents';
import { 
  format, 
  isPast, 
  isFuture, 
  isToday, 
  isSameDay, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  getDay, 
  addMonths, 
  subMonths,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval as eachDay,
  addDays,
  isSameMonth
} from 'date-fns';
import { Search, ChevronLeft, ChevronRight, Calendar, Sparkles, Coffee } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

import { EventCard } from '@/components/calendar/EventCard';
import { ViewToggle } from '@/components/calendar/ViewToggle';
import { CategoryFilter } from '@/components/calendar/CategoryFilter';
import { getEventImageOverride } from '@/lib/imageOverrides';
import { getCategoryName } from '@/constants/categories';
import { cn } from '@/lib/utils';

type ViewType = 'agenda' | 'month' | 'week';

export default function EventHistory() {
  const { user } = useAuth();
  const { userEvents, isGoing, isInterested, isLiked } = useUserEvents();
  const [currentView, setCurrentView] = useState<ViewType>('agenda');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  
  

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please log in to view your calendar.</p>
          <Button asChild>
            <Link to="/auth">Log In</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Get user's event IDs and combine with sample events
  const userEventIds = userEvents.map(ue => ue.event_id);
  const userEventsData = sampleEvents.filter(event => userEventIds.includes(event.id));

  // Enhanced event data with status and timing info
  const eventsWithStatus = useMemo(() => {
    return userEventsData.map(event => {
      const userEvent = userEvents.find(ue => ue.event_id === event.id);
      const eventDate = new Date(event.date);
      
      let status: string;
      
      if (isPast(eventDate)) {
        status = 'attended';
      } else if (isGoing(event.id)) {
        status = 'going';
      } else if (isInterested(event.id)) {
        status = 'interested';
      } else if (isLiked(event.id)) {
        status = 'liked';
      } else {
        status = userEvent?.status || 'unknown';
      }

      return {
        ...event,
        userStatus: status,
        eventDate,
        isPastEvent: isPast(eventDate),
        isTodayEvent: isToday(eventDate),
        isFutureEvent: isFuture(eventDate),
        userEventData: userEvent
      };
    });
  }, [userEventsData, userEvents, isGoing, isInterested, isLiked]);

  // Filter events
  const filteredEvents = useMemo(() => {
    let filtered = eventsWithStatus.filter(event => {
      const matchesSearch = searchQuery === '' || 
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategories.length === 0 || 
        selectedCategories.includes(event.category);
      
      const matchesDate = !selectedDate || isSameDay(event.eventDate, selectedDate);
      
      return matchesSearch && matchesCategory && matchesDate;
    });

    // Sort by date for agenda view
    if (currentView === 'agenda') {
      filtered.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
      // Show only future events in agenda
      filtered = filtered.filter(event => event.isFutureEvent || event.isTodayEvent);
    }
    
    return filtered;
  }, [eventsWithStatus, searchQuery, selectedCategories, selectedDate, currentView]);

  // Get next event for banner
  const nextEvent = filteredEvents.find(event => event.isFutureEvent || event.isTodayEvent);

  // Get unique categories
  const availableCategories = [...new Set(eventsWithStatus.map(event => event.category))];

  // Calendar helpers for month view
  const startOfCurrentMonth = startOfMonth(currentDate);
  const endOfCurrentMonth = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: startOfCurrentMonth, end: endOfCurrentMonth });
  const startDay = getDay(startOfCurrentMonth);

  // Week view helpers
  const startOfCurrentWeek = startOfWeek(currentDate);
  const endOfCurrentWeek = endOfWeek(currentDate);
  const daysInWeek = eachDay({ start: startOfCurrentWeek, end: endOfCurrentWeek });

  // Events by date for calendar views
  const eventsByDate = useMemo(() => {
    const eventMap = new Map<string, typeof eventsWithStatus>();
    eventsWithStatus.forEach(event => {
      const dateKey = format(event.eventDate, 'yyyy-MM-dd');
      if (!eventMap.has(dateKey)) {
        eventMap.set(dateKey, []);
      }
      eventMap.get(dateKey)!.push(event);
    });
    return eventMap;
  }, [eventsWithStatus]);

  const renderNextEventBanner = () => {
    if (!nextEvent) return null;

    return (
      <Card className="mb-6 overflow-hidden bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <img
                src={getEventImageOverride(nextEvent.title, nextEvent.image || '/placeholder.svg')}
                alt={nextEvent.title}
                className="w-16 h-16 rounded-lg object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-primary">Your Next Event</span>
              </div>
              <h3 className="font-semibold text-lg truncate">{nextEvent.title}</h3>
              <p className="text-sm text-muted-foreground">
                {format(nextEvent.eventDate, 'EEEE, MMM d')} at {nextEvent.time}
              </p>
            </div>
            <Button asChild size="sm">
              <Link to={`/events/${nextEvent.id}`}>View</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderAgendaView = () => (
    <div className="space-y-6">
      {renderNextEventBanner()}
      
      {filteredEvents.length === 0 ? (
        <div className="text-center py-12">
          <Coffee className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Free time ahead!</h3>
          <p className="text-muted-foreground mb-4">
            {selectedDate 
              ? "No events on this date. Perfect time to discover something new!"
              : "No upcoming events. Time to explore what's happening around you."
            }
          </p>
          <Button asChild>
            <Link to="/dashboard">Discover Events</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredEvents.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );

  const renderMonthView = () => {
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const emptyDays = Array.from({ length: startDay }, (_, i) => i);

    return (
      <div className="space-y-4">
        <Card className="p-4">
          {/* Month Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Week Days */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map(day => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1">
            {emptyDays.map(index => (
              <div key={`empty-${index}`} className="h-16" />
            ))}
            
            {daysInMonth.map(day => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const dayEvents = eventsByDate.get(dateKey) || [];
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const isCurrentDay = isToday(day);
              
              return (
                <button
                  key={dateKey}
                  onClick={() => setSelectedDate(isSelected ? null : day)}
                  className={cn(
                    "h-16 p-1 text-sm relative rounded-md transition-all duration-200 border",
                    "hover:bg-accent hover:border-primary/50",
                    isSelected && "bg-primary text-primary-foreground border-primary",
                    isCurrentDay && !isSelected && "bg-accent border-primary/30 font-semibold",
                    !isSameMonth(day, currentDate) && "text-muted-foreground",
                    dayEvents.length > 0 && "ring-1 ring-primary/20"
                  )}
                >
                  <div className="flex flex-col h-full">
                    <span className="font-medium">{format(day, 'd')}</span>
                    <div className="flex-1 flex flex-col gap-0.5 mt-1">
                      {dayEvents.slice(0, 2).map((event, i) => (
                        <div 
                          key={i} 
                          className="h-1 bg-primary/60 rounded-full"
                          title={event.title}
                        />
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-xs text-muted-foreground">
                          +{dayEvents.length - 2}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected date events */}
        {selectedDate && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                Events on {format(selectedDate, 'EEEE, MMM d')}
              </h3>
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(null)}>
                Clear
              </Button>
            </div>
            
            {filteredEvents.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">
                  No events on this date. Perfect time to plan something!
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredEvents.map(event => (
                  <EventCard key={event.id} event={event} compact showDate={false} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderWeekView = () => (
    <div className="space-y-4">
      <Card className="p-4">
        {/* Week Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">
            {format(startOfCurrentWeek, 'MMM d')} - {format(endOfCurrentWeek, 'MMM d, yyyy')}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(addDays(currentDate, -7))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(addDays(currentDate, 7))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Week Days */}
        <div className="grid grid-cols-7 gap-2">
          {daysInWeek.map(day => {
            const dateKey = format(day, 'yyyy-MM-dd');
            const dayEvents = eventsByDate.get(dateKey) || [];
            const isCurrentDay = isToday(day);
            
            return (
              <div key={dateKey} className="space-y-2">
                <div className={cn(
                  "text-center p-2 rounded-lg transition-colors",
                  isCurrentDay ? "bg-primary text-primary-foreground" : "bg-muted"
                )}>
                  <div className="text-xs font-medium">{format(day, 'EEE')}</div>
                  <div className="text-lg font-bold">{format(day, 'd')}</div>
                </div>
                
                <div className="space-y-1 min-h-[200px]">
                  {dayEvents.map(event => (
                    <div
                      key={event.id}
                      className="p-2 rounded bg-primary/10 text-xs cursor-pointer hover:bg-primary/20 transition-colors"
                      onClick={() => window.location.href = `/events/${event.id}`}
                    >
                      <div className="font-medium truncate">{event.title}</div>
                      <div className="text-muted-foreground">{event.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b">
        <div className="p-4 space-y-4">
          <h1 className="text-2xl font-bold">Calendar</h1>
          
          <ViewToggle currentView={currentView} onViewChange={setCurrentView} />
          
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <CategoryFilter
              selectedCategories={selectedCategories}
              onCategoryChange={setSelectedCategories}
              availableCategories={availableCategories}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {currentView === 'agenda' && renderAgendaView()}
        {currentView === 'month' && renderMonthView()}
        {currentView === 'week' && renderWeekView()}
      </div>


    </div>
  );
}