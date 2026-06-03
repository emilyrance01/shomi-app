import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface EventMarker {
  id: string;
  title: string;
  description?: string;
  category?: string;
  location: string;
  start_date: string;
  latitude: number;
  longitude: number;
}

interface EventMapProps {
  events: EventMarker[];
  onEventClick?: (event: EventMarker) => void;
  className?: string;
}

const categoryColors: Record<string, string> = {
  music: '#FF6B6B',
  concerts: '#FF6B6B',
  local_gigs: '#FF6B6B',
  food: '#45B7D1',
  sports: '#4ECDC4',
  art: '#96CEB4',
  culture: '#96CEB4',
  social: '#FD79A8',
  technology: '#FECA57',
  tech: '#FECA57',
  business: '#A29BFE',
  education: '#FDCB6E',
  health: '#6C5CE7',
  travel: '#55A3FF',
  gaming: '#55A3FF',
  photography: '#A29BFE',
  fashion: '#FD79A8',
  movies: '#FDCB6E',
  books: '#96CEB4',
  outdoor: '#4ECDC4',
  cooking: '#45B7D1',
  dancing: '#FD79A8',
  comedy: '#FECA57',
  volunteering: '#96CEB4',
  other: '#74B9FF',
  default: '#74B9FF',
};

const EventMap: React.FC<EventMapProps> = ({ events, onEventClick, className = "" }) => {
  const [legendOpen, setLegendOpen] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [initFailed, setInitFailed] = useState<string | null>(null);
  const { toast } = useToast();

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.longitude, position.coords.latitude]);
        },
        (error) => {
          console.log('Location access denied or unavailable');
          // Default to Melbourne, Australia if location unavailable
          setUserLocation([144.9631, -37.8136]);
        }
      );
    } else {
      // Default to Melbourne, Australia if geolocation unavailable
      setUserLocation([144.9631, -37.8136]);
    }
  }, []);

  // Fallback if geolocation hangs: set a default after 2s
  useEffect(() => {
    if (userLocation) return;
    const t = setTimeout(() => {
      if (!userLocation) setUserLocation([144.9631, -37.8136]);
    }, 2000);
    return () => clearTimeout(t);
  }, [userLocation]);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || !userLocation) {
      console.log('EventMap: Waiting for container or location', { hasContainer: !!mapContainer.current, userLocation });
      return;
    }

    const initializeMap = async () => {
      try {
        console.log('EventMap: Initializing map with user location:', userLocation);
        // Get Mapbox token from our edge function
        const { data, error } = await supabase.functions.invoke('get-mapbox-token');
        
        console.log('EventMap: Mapbox token response:', { hasData: !!data, hasToken: !!data?.token, error });
        
        if (error || !data?.token) {
          const msg = !data?.token ? "Mapbox token not configured" : "Could not load map";
          console.error('Map initialization failed:', msg, error);
          toast({ title: "Map Error", description: msg + ". Please check Mapbox configuration.", variant: "destructive" });
          setInitFailed(msg);
          setLoading(false);
          return;
        }

        mapboxgl.accessToken = data.token;

        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: 'mapbox://styles/mapbox/light-v11',
          center: userLocation,
          zoom: 11.5, // Zoom level that shows approximately 15km radius
          pitch: 45,
        });

        // Add 15km radius circle around user location
        map.current.on('load', () => {
          // Add the circle source for 15km radius
          map.current!.addSource('user-radius', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'Point',
                coordinates: userLocation
              }
            }
          });

          // Add circle layer with 15km radius
          map.current!.addLayer({
            id: 'user-radius-circle',
            type: 'circle',
            source: 'user-radius',
            paint: {
              'circle-radius': {
                stops: [
                  [0, 0],
                  [20, 15000] // 15km in meters at zoom level 20
                ],
                base: 2
              },
              'circle-color': '#4285F4',
              'circle-opacity': 0.1,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#4285F4',
              'circle-stroke-opacity': 0.3
            }
          });
        });

        // Add navigation controls
        map.current.addControl(
          new mapboxgl.NavigationControl({
            visualizePitch: true,
          }),
          'top-right'
        );

        // Add user location marker
        new mapboxgl.Marker({
          color: '#4285F4',
          scale: 0.8
        })
          .setLngLat(userLocation)
          .setPopup(
            new mapboxgl.Popup({ offset: 25 })
              .setHTML('<div class="p-2"><strong>Your Location</strong></div>')
          )
          .addTo(map.current);

        setLoading(false);

        // Add event markers
        addEventMarkers();

      } catch (error) {
        console.error('Map initialization error:', error);
        toast({
          title: "Map Error",
          description: "Failed to initialize map.",
          variant: "destructive"
        });
        setLoading(false);
      }
    };

    initializeMap();

    return () => {
      map.current?.remove();
    };
  }, [userLocation, toast]);

  // Add event markers when events change
  useEffect(() => {
    if (map.current && !loading) {
      addEventMarkers();
    }
  }, [events, loading]);

  const addEventMarkers = () => {
    if (!map.current) return;

    // Remove existing event markers
    const existingMarkers = document.querySelectorAll('.event-marker');
    existingMarkers.forEach(marker => marker.remove());

    // Add new markers for events with coordinates
    events.forEach(event => {
      if (event.latitude && event.longitude) {
        const color = categoryColors[event.category?.toLowerCase() || 'default'];
        
        // Create custom marker element
        const markerEl = document.createElement('div');
        markerEl.className = 'event-marker';
        markerEl.style.cssText = `
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background-color: ${color};
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: pointer;
          transition: transform 0.2s ease;
        `;
        
        markerEl.addEventListener('mouseenter', () => {
          markerEl.style.transform = 'scale(1.2)';
        });
        
        markerEl.addEventListener('mouseleave', () => {
          markerEl.style.transform = 'scale(1)';
        });

        const formatDate = (dateString: string) => {
          const date = new Date(dateString);
          return date.toLocaleDateString([], { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });
        };

        const popup = new mapboxgl.Popup({ 
          offset: 25,
          className: 'custom-popup'
        }).setHTML(`
          <div class="p-3 max-w-sm">
            <h3 class="font-semibold text-lg mb-2">${event.title}</h3>
            ${event.description ? `<p class="text-sm text-gray-600 mb-2">${event.description.substring(0, 100)}${event.description.length > 100 ? '...' : ''}</p>` : ''}
            <div class="text-xs text-gray-500 space-y-1">
              <div>📅 ${formatDate(event.start_date)}</div>
              <div>📍 ${event.location}</div>
              ${event.category ? `<div class="inline-block px-2 py-1 rounded text-xs" style="background-color: ${color}20; color: ${color}">${event.category}</div>` : ''}
            </div>
          </div>
        `);

        const marker = new mapboxgl.Marker(markerEl)
          .setLngLat([event.longitude, event.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        // Handle marker click
        markerEl.addEventListener('click', () => {
          if (onEventClick) {
            onEventClick(event);
          }
        });
      }
    });

    // Fit map to show all markers if there are events
    if (events.length > 0) {
      const validEvents = events.filter(e => e.latitude && e.longitude);
      if (validEvents.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        
        // Include user location in bounds
        if (userLocation) {
          bounds.extend(userLocation);
        }
        
        // Include all event locations
        validEvents.forEach(event => {
          bounds.extend([event.longitude, event.latitude]);
        });

        map.current?.fitBounds(bounds, { 
          padding: 50,
          maxZoom: 15
        });
      }
    }
  };

  const findNearbyEvents = () => {
    if (!userLocation) {
      toast({
        title: "Location Required",
        description: "Please enable location access to find nearby events.",
        variant: "destructive"
      });
      return;
    }

    // Filter events within 10km of user location
    const nearbyEvents = events.filter(event => {
      if (!event.latitude || !event.longitude) return false;
      
      const distance = calculateDistance(
        userLocation[1], userLocation[0], 
        event.latitude, event.longitude
      );
      return distance <= 10; // 10km radius
    });

    if (nearbyEvents.length > 0) {
      toast({
        title: "Nearby Events",
        description: `Found ${nearbyEvents.length} event${nearbyEvents.length !== 1 ? 's' : ''} within 10km of your location.`,
      });
      
      // Zoom to nearby events
      if (nearbyEvents.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        bounds.extend(userLocation);
        nearbyEvents.forEach(event => {
          bounds.extend([event.longitude, event.latitude]);
        });
        
        map.current?.fitBounds(bounds, { 
          padding: 50,
          maxZoom: 15
        });
      }
    } else {
      toast({
        title: "No Nearby Events",
        description: "No events found within 10km of your location.",
      });
    }
  };

  // Helper function to calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  return (
    <div className={`relative h-full w-full ${className}`}>
      <div ref={mapContainer} className="w-full h-full rounded-lg shadow-lg" />
      
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 bg-muted rounded-lg flex items-center justify-center z-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading map...</p>
          </div>
        </div>
      )}

      {/* Error overlay */}
      {initFailed && (
        <div className="absolute inset-0 bg-muted rounded-lg flex items-center justify-center z-20">
          <div className="text-center p-4">
            <p className="text-sm text-muted-foreground mb-2">Map is unavailable: {initFailed}.</p>
            <a
              href="https://supabase.com/dashboard/project/zcosocrefvwkquuyguhs/settings/functions"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline"
            >
              Configure Mapbox token in Supabase
            </a>
          </div>
        </div>
      )}

      {/* Map Controls */}
      {!loading && !initFailed && (
        <>
          <div className="absolute top-4 left-4 z-10 space-y-2">
            <Button
              onClick={findNearbyEvents}
              variant="secondary"
              size="sm"
              className="bg-white/90 backdrop-blur-sm hover:bg-white"
            >
              📍 Find Nearby
            </Button>
          </div>

          {/* Legend - collapsible */}
          <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg text-xs max-w-[180px]">
            <button
              onClick={() => setLegendOpen(!legendOpen)}
              className="flex items-center justify-between w-full px-3 py-2 font-semibold"
            >
              <span>Categories</span>
              {legendOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </button>
            {legendOpen && (
              <div className="px-3 pb-2 grid grid-cols-1 gap-0.5">
                {Object.entries(categoryColors).slice(0, -1).map(([category, color]) => (
                  <div key={category} className="flex items-center gap-1.5">
                    <div 
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: color }}
                    />
                    <span className="capitalize truncate">{category}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default EventMap;