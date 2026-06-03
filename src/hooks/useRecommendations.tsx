import { useState, useEffect } from 'react';
import { Event } from '@/components/EventCard';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { getCategoryName } from '@/constants/categories';

interface UserProfile {
  interests?: string[];
  location?: string;
}

interface UserPreferences {
  interests?: string[];
  location?: string;
  latitude?: number;
  longitude?: number;
  max_distance_km?: number;
  budget_min?: number;
  budget_max?: number;
  genres?: string[];
}

interface RecommendationScore {
  eventId: string;
  score: number;
  reasons: string[];
}

export function useRecommendations(events: Event[]) {
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userPreferences, setUserPreferences] = useState<UserPreferences | null>(null);
  const [recommendedEvents, setRecommendedEvents] = useState<Event[]>(events);
  const [loading, setLoading] = useState(false);

  // Fetch user profile and preferences
  useEffect(() => {
    if (user) {
      fetchUserProfile();
      fetchUserPreferences();
    }
  }, [user]);

  // Recalculate recommendations when events, profile, or preferences change
  useEffect(() => {
    if ((userProfile || userPreferences) && events.length > 0) {
      calculateRecommendations();
    } else {
      setRecommendedEvents(events);
    }
  }, [events, userProfile, userPreferences]);

  const fetchUserProfile = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('interests, location')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setUserProfile(data);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUserProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPreferences = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('interests, location, latitude, longitude, max_distance_km, budget_min, budget_max, genres')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setUserPreferences(data);
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      setUserPreferences(null);
    }
  };

  // Calculate distance between two points using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of Earth in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const calculateRecommendations = () => {
    // Get user interests from both profile and preferences
    const profileInterests = userProfile?.interests || [];
    const preferencesInterests = userPreferences?.interests || [];
    const preferencesGenres = userPreferences?.genres || [];
    const allUserInterests = [...new Set([...profileInterests, ...preferencesInterests, ...preferencesGenres])];
    
    // Get user location from preferences (more detailed) or profile
    const userLat = userPreferences?.latitude;
    const userLon = userPreferences?.longitude;
    const userLocation = userPreferences?.location || userProfile?.location;
    const maxDistance = userPreferences?.max_distance_km || 25; // Default 25km
    
    if (allUserInterests.length === 0 && !userLocation) {
      setRecommendedEvents(events);
      return;
    }

    const eventScores: RecommendationScore[] = [];

    events.forEach(event => {
      let score = 0;
      const reasons: string[] = [];

      // Category matching (highest weight) - exact match with user's interests
      if (allUserInterests.includes(event.category)) {
        score += 50;
        const categoryName = getCategoryName(event.category);
        reasons.push(`Matches your interest in ${categoryName}`);
      }

      // Interest keyword matching in title and description
      const eventText = `${event.title} ${event.description}`.toLowerCase();
      allUserInterests.forEach(interestValue => {
        const categoryName = getCategoryName(interestValue).toLowerCase();
        if (eventText.includes(categoryName) || eventText.includes(interestValue.toLowerCase())) {
          score += 20;
          reasons.push(`Related to ${getCategoryName(interestValue)}`);
        }
      });

      // Location proximity using coordinates (most accurate)
      if (userLat && userLon && event.latitude && event.longitude) {
        const distance = calculateDistance(userLat, userLon, event.latitude, event.longitude);
        
        if (distance <= maxDistance) {
          // Closer events get higher scores
          const proximityScore = Math.max(30 - (distance / maxDistance) * 30, 5);
          score += proximityScore;
          reasons.push(`${distance.toFixed(1)}km away`);
        }
      }
      // Fallback to text-based location matching
      else if (userLocation && event.location) {
        const eventLocationLower = event.location.toLowerCase();
        const userLocationLower = userLocation.toLowerCase();
        
        if (eventLocationLower.includes(userLocationLower) || userLocationLower.includes(eventLocationLower)) {
          score += 15;
          reasons.push(`Near your location`);
        }
      }

      // Budget considerations
      if (userPreferences?.budget_min !== undefined && userPreferences?.budget_max !== undefined) {
        // Assuming event has a price field - this might need adjustment based on your Event interface
        const eventPrice = parseFloat(event.price?.replace(/[^0-9.]/g, '') || '0');
        if (eventPrice >= userPreferences.budget_min && eventPrice <= userPreferences.budget_max) {
          score += 10;
          reasons.push(`Within your budget`);
        }
      }

      // Event popularity (attendee count)
      const attendeeRatio = event.attendees.length / event.maxAttendees;
      if (attendeeRatio > 0.7) {
        score += 10;
        reasons.push(`Popular event`);
      } else if (attendeeRatio < 0.3) {
        score += 5;
        reasons.push(`Exclusive small group`);
      }

      // Price preference (free events get slight boost)
      if (event.price === 'Free' || event.price === 'Free Entry') {
        score += 5;
        reasons.push(`Free event`);
      }

      // Time relevance (upcoming events get priority)
      const eventDate = new Date(event.date);
      const now = new Date();
      const daysUntil = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysUntil <= 7 && daysUntil >= 0) {
        score += 10;
        reasons.push(`Happening soon`);
      }

      eventScores.push({
        eventId: event.id,
        score: Math.max(score, 1), // Minimum score of 1
        reasons
      });
    });

    // Sort events by recommendation score
    eventScores.sort((a, b) => b.score - a.score);

    // Reorder events based on scores
    const sortedEvents = eventScores.map(scoreItem => 
      events.find(event => event.id === scoreItem.eventId)!
    );

    setRecommendedEvents(sortedEvents);
  };

  const getRecommendationReason = (eventId: string): string[] => {
    const profileInterests = userProfile?.interests || [];
    const preferencesInterests = userPreferences?.interests || [];
    const preferencesGenres = userPreferences?.genres || [];
    const allUserInterests = [...new Set([...profileInterests, ...preferencesInterests, ...preferencesGenres])];
    
    if (allUserInterests.length === 0) return [];
    
    const event = events.find(e => e.id === eventId);
    if (!event) return [];

    const reasons: string[] = [];

    // Check category match
    if (allUserInterests.includes(event.category)) {
      const categoryName = getCategoryName(event.category);
      reasons.push(`Matches your interest in ${categoryName}`);
    }

    // Check keyword matches
    const eventText = `${event.title} ${event.description}`.toLowerCase();
    allUserInterests.forEach(interestValue => {
      const categoryName = getCategoryName(interestValue).toLowerCase();
      if (eventText.includes(categoryName) || eventText.includes(interestValue.toLowerCase())) {
        reasons.push(`Related to ${getCategoryName(interestValue)}`);
      }
    });

    return reasons.slice(0, 2); // Return top 2 reasons
  };

  // Get events near user location
  const getNearbyEvents = (distanceKm: number = 25): Event[] => {
    if (!userPreferences?.latitude || !userPreferences?.longitude) {
      return recommendedEvents.slice(0, 10);
    }

    return events.filter(event => {
      if (!event.latitude || !event.longitude) return false;
      const distance = calculateDistance(
        userPreferences.latitude!,
        userPreferences.longitude!,
        event.latitude,
        event.longitude
      );
      return distance <= distanceKm;
    }).sort((a, b) => {
      const distanceA = calculateDistance(userPreferences.latitude!, userPreferences.longitude!, a.latitude!, a.longitude!);
      const distanceB = calculateDistance(userPreferences.latitude!, userPreferences.longitude!, b.latitude!, b.longitude!);
      return distanceA - distanceB;
    });
  };

  return {
    recommendedEvents,
    getRecommendationReason,
    getNearbyEvents,
    userProfile,
    userPreferences,
    loading,
    refreshRecommendations: calculateRecommendations
  };
}