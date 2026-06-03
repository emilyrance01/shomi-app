import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Settings, Search, Loader2 } from 'lucide-react';
import { Event } from './EventCard';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { MapEventPopup } from './MapEventPopup';

interface MapProps {
  events: Event[];
  onEventSelect?: (event: Event) => void;
  className?: string;
  initialCity?: string;
}

interface CityOption {
  place_name: string;
  place_type: string[];
  center: [number, number];
  relevance: number;
}

export function Map({ events, onEventSelect, className, initialCity }: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapboxToken, setMapboxToken] = useState('');
  const [mapInitialized, setMapInitialized] = useState(false);
  const [cityQuery, setCityQuery] = useState(initialCity || '');
  const [cityOptions, setCityOptions] = useState<CityOption[]>([]);
  const [showCityOptions, setShowCityOptions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCity, setSelectedCity] = useState<CityOption | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedPopupEvent, setSelectedPopupEvent] = useState<Event | null>(null);

  // Initialize map with Mapbox token from Supabase
  useEffect(() => {
    const getMapboxToken = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('get-mapbox-token');
        
        if (error) {
          console.error('Error getting Mapbox token:', error);
          return;
        }

        if (data?.token) {
          setMapboxToken(data.token);
          initializeMap(data.token);
        }
      } catch (error) {
        console.error('Error fetching Mapbox token:', error);
      }
    };

    getMapboxToken();
  }, []);

  const initializeMap = (token: string) => {
    if (!mapContainer.current || !token) return;

    try {
      mapboxgl.accessToken = token;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: selectedCity?.center || [-74.006, 40.7128], // Default to NYC
        zoom: selectedCity ? 11 : 10,
        pitch: 30,
      });

      // Add navigation controls
      map.current.addControl(
        new mapboxgl.NavigationControl({
          visualizePitch: true,
        }),
        'top-right'
      );

      // Enable interaction
      map.current.scrollZoom.enable();
      
      map.current.on('load', () => {
        setMapInitialized(true);
        addEventMarkers();
      });

    } catch (error) {
      console.error('Error initializing map:', error);
    }
  };

  // Search for cities using Mapbox Geocoding API
  const searchCities = async (query: string) => {
    if (!query || query.length < 2) {
      setCityOptions([]);
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('search-addresses', {
        body: { 
          query, 
          types: ['place', 'region', 'country'] // Focus on cities, regions, countries
        }
      });

      if (error) {
        console.error('City search error:', error);
        setCityOptions([]);
        return;
      }

      if (data?.suggestions) {
        // Filter for city-like places
        const cityResults = data.suggestions.filter((suggestion: any) => 
          suggestion.place_type.some((type: string) => 
            ['place', 'region', 'country'].includes(type)
          )
        ).map((suggestion: any) => ({
          place_name: suggestion.place_name,
          place_type: suggestion.place_type,
          center: suggestion.coordinates,
          relevance: suggestion.relevance
        }));

        setCityOptions(cityResults.slice(0, 5)); // Limit to 5 results
      } else {
        setCityOptions([]);
      }
    } catch (error) {
      console.error('City search error:', error);
      setCityOptions([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounced city search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (cityQuery.trim()) {
        searchCities(cityQuery);
      } else {
        setCityOptions([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [cityQuery]);

  // Handle clicking outside city dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(event.target as Node)) {
        setShowCityOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCitySelect = (city: CityOption) => {
    setSelectedCity(city);
    setCityQuery(city.place_name);
    setShowCityOptions(false);
    
    // Fly to the selected city
    if (map.current) {
      map.current.flyTo({
        center: city.center,
        zoom: 11,
        duration: 2000,
        essential: true
      });
    }
  };

  const addEventMarkers = () => {
    if (!map.current || !events.length) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Sample coordinates for events (in a real app, events would have lat/lng)
    const getEventCoordinates = (index: number) => {
      const baseCoords = selectedCity?.center || [-74.006, 40.7128];
      const offsetScale = 0.01; // Small offset for demo purposes
      
      return [
        baseCoords[0] + (Math.random() - 0.5) * offsetScale,
        baseCoords[1] + (Math.random() - 0.5) * offsetScale
      ] as [number, number];
    };

    events.forEach((event, index) => {
      const coord = getEventCoordinates(index);
      
      // Create custom marker element
      const markerEl = document.createElement('div');
      markerEl.className = 'marker';
      markerEl.style.cssText = `
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)));
        border: 3px solid white;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 10px rgba(0,0,0,0.3);
        transition: transform 0.2s ease;
      `;
      
      const icon = document.createElement('div');
      icon.innerHTML = '🎉';
      icon.style.fontSize = '16px';
      markerEl.appendChild(icon);

      // Add hover effect
      markerEl.addEventListener('mouseenter', () => {
        markerEl.style.transform = 'scale(1.1)';
      });
      markerEl.addEventListener('mouseleave', () => {
        markerEl.style.transform = 'scale(1)';
      });

      // Create marker
      const marker = new mapboxgl.Marker(markerEl)
        .setLngLat(coord)
        .addTo(map.current!);

      // Add click event to open rich popup
      markerEl.addEventListener('click', () => {
        setSelectedPopupEvent(event);
        onEventSelect?.(event);
      });

      markersRef.current.push(marker);
    });
  };

  useEffect(() => {
    if (mapInitialized) {
      addEventMarkers();
    }
  }, [events, mapInitialized, selectedCity]);

  useEffect(() => {
    return () => {
      markersRef.current.forEach(marker => marker.remove());
      map.current?.remove();
    };
  }, []);

  if (!mapboxToken) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="h-5 w-5 text-primary" />
            <span>Event Map</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-accent/10 p-4 rounded-lg">
            <div className="flex items-center justify-center space-x-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <p className="text-sm text-muted-foreground">Loading map...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MapPin className="h-5 w-5 text-primary" />
            <span>Event Map</span>
          </div>
        </CardTitle>
        
        {/* City Selection */}
        <div className="relative" ref={cityDropdownRef}>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for a city..."
              value={cityQuery}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setShowCityOptions(true);
              }}
              onFocus={() => setShowCityOptions(true)}
              className="pl-10 pr-10"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* City Options Dropdown */}
          {showCityOptions && cityOptions.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border border-border rounded-md shadow-md max-h-60 overflow-auto">
              {cityOptions.map((city, index) => (
                <div
                  key={index}
                  onClick={() => handleCitySelect(city)}
                  className="px-3 py-2 cursor-pointer flex items-start space-x-2 hover:bg-accent transition-colors"
                >
                  <div className="text-lg flex-shrink-0 mt-0.5">
                    {city.place_type.includes('country') ? '🌍' : 
                     city.place_type.includes('region') ? '🏞️' : '🏙️'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">
                      {city.place_name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {city.place_type.includes('country') ? 'Country' : 
                       city.place_type.includes('region') ? 'Region' : 'City'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div 
          ref={mapContainer} 
          className="h-96 w-full rounded-b-lg"
          style={{ minHeight: '384px' }}
        />
      </CardContent>

      <MapEventPopup
        event={selectedPopupEvent}
        open={!!selectedPopupEvent}
        onClose={() => setSelectedPopupEvent(null)}
      />
    </Card>
  );
}