import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Users, Plus, Edit, Eye, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useHostAuth } from "@/hooks/useHostAuth";

interface Venue {
  id: string;
  name: string;
  description?: string;
  address?: string;
  city?: string;
  capacity?: number;
  venue_type?: string;
  image_urls?: string[];
}

export default function HostVenues() {
  const { host } = useHostAuth();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (host) {
      fetchVenues();
    }
  }, [host]);

  const fetchVenues = async () => {
    try {
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .eq('host_id', host?.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching venues:', error);
        return;
      }

      setVenues(data || []);
    } catch (error) {
      console.error('Error fetching venues:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading venues...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">My Venues</h1>
          <p className="text-muted-foreground">Manage your venues and their content</p>
        </div>
        
        <Button asChild>
          <Link to="/host/dashboard/venues/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Venue
          </Link>
        </Button>
      </div>

      {/* Venues Grid */}
      {venues.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venues.map((venue) => (
            <Card key={venue.id} className="overflow-hidden">
              {venue.image_urls && venue.image_urls.length > 0 ? (
                <img 
                  src={venue.image_urls[0]} 
                  alt={venue.name}
                  className="w-full h-48 object-cover"
                />
              ) : (
                <div className="w-full h-48 bg-muted flex items-center justify-center">
                  <MapPin className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
              
              <CardHeader>
                <CardTitle className="text-lg">{venue.name}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {venue.description || 'No description available'}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="flex items-center text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mr-1" />
                  <span>{venue.address}, {venue.city}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {venue.venue_type && (
                      <Badge variant="outline">{venue.venue_type}</Badge>
                    )}
                    {venue.capacity && (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Users className="h-4 w-4 mr-1" />
                        <span>{venue.capacity}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline" asChild className="flex-1">
                    <Link to={`/venue/${venue.id}`}>
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Link>
                  </Button>
                  
                  <Button size="sm" variant="outline" asChild className="flex-1">
                    <Link to={`/host/venues/${venue.id}/posts`}>
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Posts
                    </Link>
                  </Button>
                  
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/host/venues/${venue.id}/edit`}>
                      <Edit className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No venues yet</h3>
          <p className="text-muted-foreground mb-4">
            Add your first venue to start showcasing your business.
          </p>
          <Button asChild>
            <Link to="/host/dashboard/venues/new">
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Venue
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}