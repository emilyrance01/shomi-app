import { useState, useEffect } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { sampleEvents } from '@/data/sampleEvents';
import { Link } from 'react-router-dom';

export function NearMeSection() {
  const [nearbyEvents, setNearbyEvents] = useState(sampleEvents.slice(0, 3));
  const [locationEnabled, setLocationEnabled] = useState(false);

  useEffect(() => {
    // Check if geolocation is available
    if ('geolocation' in navigator) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setLocationEnabled(result.state === 'granted');
      });
    }
  }, []);

  return (
    <section className="py-6 px-4">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold">Near You</h2>
          </div>
          {!locationEnabled && (
            <Button size="sm" variant="outline" className="gap-2">
              <Navigation className="h-4 w-4" />
              Enable Location
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {nearbyEvents.map((event) => (
            <Link key={event.id} to={`/events/${event.id}`}>
              <Card className="overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="flex gap-3">
                    <div className="w-24 h-24 flex-shrink-0">
                      <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 py-3 pr-3 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-sm truncate">{event.title}</h3>
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          {event.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                        {event.description}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate">0.5 mi • {event.location}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <Button variant="ghost" className="w-full mt-3" asChild>
          <Link to="/search">View All Nearby Events</Link>
        </Button>
      </div>
    </section>
  );
}