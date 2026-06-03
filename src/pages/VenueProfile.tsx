import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Mail, Globe, Calendar, Star, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Venue {
  id: string;
  name: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  capacity?: number;
  venue_type?: string;
  amenities?: string[];
  image_urls?: string[];
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
}

interface VenuePost {
  id: string;
  title: string;
  content?: string;
  image_urls: string[];
  post_type: string;
  is_featured: boolean;
  created_at: string;
}

export default function VenueProfile() {
  const { venueId } = useParams<{ venueId: string }>();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [posts, setPosts] = useState<VenuePost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (venueId) {
      fetchVenueData();
    }
  }, [venueId]);

  const fetchVenueData = async () => {
    try {
      // Fetch venue details
      const { data: venueData, error: venueError } = await supabase
        .from('venues')
        .select('*')
        .eq('id', venueId)
        .single();

      if (venueError) {
        console.error('Error fetching venue:', venueError);
        return;
      }

      setVenue(venueData);

      // Fetch venue posts
      const { data: postsData, error: postsError } = await supabase
        .from('venue_posts')
        .select('*')
        .eq('venue_id', venueId)
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (postsError) {
        console.error('Error fetching posts:', postsError);
        return;
      }

      setPosts(postsData || []);
    } catch (error) {
      console.error('Error fetching venue data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading venue...</p>
        </div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Venue not found</h1>
          <p className="text-muted-foreground">This venue does not exist or is not available.</p>
        </div>
      </div>
    );
  }

  const featuredPosts = posts.filter(post => post.is_featured);
  const regularPosts = posts.filter(post => !post.is_featured);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative h-64 bg-gradient-to-r from-primary/10 to-primary/20">
        {venue.image_urls && venue.image_urls.length > 0 ? (
          <img 
            src={venue.image_urls[0]} 
            alt={venue.name}
            className="w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute bottom-6 left-6">
          <h1 className="text-3xl font-bold text-white">{venue.name}</h1>
          <div className="flex items-center text-white/80 mt-2">
            <MapPin className="h-4 w-4 mr-1" />
            <span>{venue.address}, {venue.city}</span>
          </div>
        </div>
      </div>

      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="posts" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="posts">Posts</TabsTrigger>
                <TabsTrigger value="gallery">Gallery</TabsTrigger>
                <TabsTrigger value="events">Events</TabsTrigger>
              </TabsList>
              
              <TabsContent value="posts" className="space-y-6">
                {/* Featured Posts */}
                {featuredPosts.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Featured</h3>
                    {featuredPosts.map((post) => (
                      <Card key={post.id} className="overflow-hidden">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
                          {post.image_urls.length > 0 && (
                            <div className="md:col-span-1">
                              <img 
                                src={post.image_urls[0]} 
                                alt={post.title}
                                className="w-full h-48 md:h-full object-cover"
                              />
                            </div>
                          )}
                          <div className={post.image_urls.length > 0 ? "md:col-span-2" : "md:col-span-3"}>
                            <CardHeader>
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-lg">{post.title}</CardTitle>
                                <div className="flex items-center space-x-2">
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                  <Badge variant="secondary">{post.post_type}</Badge>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <p className="text-muted-foreground">{post.content}</p>
                              <p className="text-xs text-muted-foreground mt-3">
                                {new Date(post.created_at).toLocaleDateString()}
                              </p>
                            </CardContent>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Regular Posts */}
                {regularPosts.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Recent Posts</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {regularPosts.map((post) => (
                        <Card key={post.id} className="overflow-hidden">
                          {post.image_urls.length > 0 && (
                            <img 
                              src={post.image_urls[0]} 
                              alt={post.title}
                              className="w-full h-48 object-cover"
                            />
                          )}
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-base">{post.title}</CardTitle>
                              <Badge variant="outline">{post.post_type}</Badge>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="text-sm text-muted-foreground line-clamp-3">{post.content}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                              {new Date(post.created_at).toLocaleDateString()}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {posts.length === 0 && (
                  <div className="text-center py-12">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No posts available yet.</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="gallery">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {venue.image_urls?.map((imageUrl, index) => (
                    <img 
                      key={index}
                      src={imageUrl} 
                      alt={`${venue.name} ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  ))}
                  {posts.flatMap(post => post.image_urls).map((imageUrl, index) => (
                    <img 
                      key={`post-${index}`}
                      src={imageUrl} 
                      alt={`Post image ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="events">
                <div className="text-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Event integration coming soon.</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Venue Info */}
            <Card>
              <CardHeader>
                <CardTitle>Venue Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {venue.description && (
                  <p className="text-sm text-muted-foreground">{venue.description}</p>
                )}
                
                <div className="space-y-3">
                  {venue.venue_type && (
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{venue.venue_type}</Badge>
                    </div>
                  )}
                  
                  {venue.capacity && (
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Capacity: {venue.capacity}</span>
                    </div>
                  )}
                  
                  {venue.contact_phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{venue.contact_phone}</span>
                    </div>
                  )}
                  
                  {venue.contact_email && (
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{venue.contact_email}</span>
                    </div>
                  )}
                  
                  {venue.website_url && (
                    <div className="flex items-center space-x-2">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <a 
                        href={venue.website_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        Visit Website
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Amenities */}
            {venue.amenities && venue.amenities.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Amenities</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {venue.amenities.map((amenity, index) => (
                      <Badge key={index} variant="secondary">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Contact CTA */}
            <Card>
              <CardContent className="pt-6">
                <Button className="w-full">
                  Contact Venue
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}