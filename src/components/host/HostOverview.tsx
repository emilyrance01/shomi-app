import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, Users, DollarSign, TrendingUp, Plus, AlertCircle, User, Building, Camera, Heart, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useHostFollowers } from "@/hooks/useHostFollowers";
import { useHostGallery } from "@/hooks/useHostGallery";
import { useToast } from "@/hooks/use-toast";

interface Host {
  id: string;
  organization_name: string;
  contact_person: string;
  verification_status: string;
  subscription_plan: string;
  description?: string;
}

interface DashboardStats {
  totalEvents: number;
  totalVenues: number;
  totalRevenue: number;
  totalAttendees: number;
  recentEvents: any[];
}

interface HostOverviewProps {
  host: Host | null;
}

export function HostOverview({ host }: HostOverviewProps) {
  const { followers } = useHostFollowers(host?.id);
  const { items: galleryItems, uploadImage, loading: galleryLoading } = useHostGallery(host?.id);
  const { toast } = useToast();
  
  const [stats, setStats] = useState<DashboardStats>({
    totalEvents: 0,
    totalVenues: 0,
    totalRevenue: 0,
    totalAttendees: 0,
    recentEvents: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (host) {
      fetchDashboardStats();
    }
  }, [host]);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);

      // Fetch venues count
      const { count: venuesCount } = await supabase
        .from('venues')
        .select('*', { count: 'exact', head: true })
        .eq('host_id', host?.id);

      // Fetch upcoming events (events where start_date > now())
      const { data: events, count: eventsCount } = await supabase
        .from('hosted_events')
        .select('*', { count: 'exact' })
        .eq('host_id', host?.id)
        .gte('start_date', new Date().toISOString()) // Only upcoming events
        .order('start_date', { ascending: true }) // Order by earliest first
        .limit(5);

      // Calculate total revenue and attendees from analytics
      const { data: analytics } = await supabase
        .from('event_analytics')
        .select('revenue, registrations')
        .in('hosted_event_id', events?.map(e => e.id) || []);

      const totalRevenue = analytics?.reduce((sum, a) => sum + (a.revenue || 0), 0) || 0;
      const totalAttendees = analytics?.reduce((sum, a) => sum + (a.registrations || 0), 0) || 0;

      setStats({
        totalEvents: eventsCount || 0,
        totalVenues: venuesCount || 0,
        totalRevenue,
        totalAttendees,
        recentEvents: events || [] // This will now contain upcoming events
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGalleryUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !host) return;

    try {
      await uploadImage(file, '', 'venue');
      toast({
        title: "Success",
        description: "Image uploaded to gallery",
      });
    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: "Error",
        description: "Failed to upload image",
        variant: "destructive",
      });
    }
  };

  const approveEvent = async (eventId: string) => {
    try {
      const { error } = await supabase
        .from('hosted_events')
        .update({ approval_status: 'approved' })
        .eq('id', eventId);
      if (error) throw error;
      toast({ title: 'Event approved', description: 'Your event is now live.' });
      fetchDashboardStats();
    } catch (error: any) {
      toast({ title: 'Approval failed', description: error.message || 'Could not approve event', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {!host ? (
        <Card className="border shadow-sm">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Complete Your Profile</h3>
            <p className="text-muted-foreground">Please complete your host profile setup to view your dashboard.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Header with Profile Info - Similar to Personal Profile */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              {/* Business Profile Picture */}
              <div className="relative">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-bold">
                  {host.organization_name?.charAt(0) || host.contact_person?.charAt(0) || 'B'}
                </div>
              </div>
              
              {/* Business Name */}
              <div>
                <h1 className="text-lg font-semibold">{host.organization_name}</h1>
                <p className="text-sm text-muted-foreground">Business Dashboard</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge 
                variant={host.verification_status === 'verified' ? 'default' : 'secondary'}
                className="text-xs"
              >
                {host.verification_status === 'verified' ? '✓ Verified' : 'Pending'}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {host.subscription_plan || 'Free'}
              </Badge>
            </div>
          </div>

          {/* Stats Section - Similar to Personal Profile */}
          <div className="px-4 pb-4">
            <div className="flex items-center gap-6 mb-4">
              <div className="text-center">
                <div className="text-sm font-semibold">{stats.totalEvents}</div>
                <div className="text-sm text-muted-foreground">events</div>
              </div>
              <div className="text-center">
                <div className="text-sm font-semibold">{followers.length}</div>
                <div className="text-sm text-muted-foreground">followers</div>
              </div>
            </div>

            {/* Business Description */}
            <div className="mb-4">
              {(host as any).description && (
                <p className="text-sm leading-relaxed text-muted-foreground">{(host as any).description}</p>
              )}
            </div>
          </div>

          {/* Gallery Section */}
          <div className="px-4 pb-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Gallery
              </h3>
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" asChild>
                  <span>
                    <Plus className="mr-2 h-4 w-4" />
                    Add
                  </span>
                </Button>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleGalleryUpload}
                />
              </label>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              {galleryItems.slice(0, 9).map((item) => (
                <div
                  key={item.id}
                  className="aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <img
                    src={item.image_url}
                    alt={item.caption || 'Gallery image'}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
              
              {/* Empty state for gallery */}
              {galleryItems.length === 0 && !galleryLoading && (
                <div className="col-span-3 aspect-video rounded-lg border-2 border-dashed border-muted-foreground/25 flex items-center justify-center">
                  <div className="text-center">
                    <Camera className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Upload your first image</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="px-4 pb-4">
              <div className="flex gap-3">
                <Button size="sm" asChild>
                      <Link to="/host/dashboard/events/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Event
                  </Link>
                </Button>
              </div>
          </div>

          <div className="max-w-6xl mx-auto px-4 space-y-6 pb-12">
            {/* Upcoming Events Feed */}
            <Card className="border shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <Calendar className="h-4 w-4 text-primary-foreground" />
                      </div>
                      Upcoming Events
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Your scheduled events coming up
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to="/host/dashboard/events">View All</Link>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center space-x-4 p-4 rounded-lg bg-muted/20">
                        <div className="h-16 w-16 bg-muted animate-pulse rounded-lg" />
                        <div className="space-y-2 flex-1">
                          <div className="h-4 bg-muted animate-pulse rounded w-1/3" />
                          <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : stats.recentEvents.length > 0 ? (
                  <div className="space-y-3">
                    {stats.recentEvents.map((event) => (
                      <div key={event.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/20 hover:bg-muted/30 transition-all duration-300 border border-border/50">
                        <div className="flex items-center space-x-4">
                          <div className="h-16 w-16 bg-muted rounded-lg flex items-center justify-center">
                            <Calendar className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-lg">{event.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {new Date(event.start_date).toLocaleDateString()} • {event.status}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              <span className="text-xs text-muted-foreground">Upcoming</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="h-10 w-10 text-muted-foreground" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">No upcoming events scheduled</h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      Create your next event to start engaging with your community and grow your audience.
                    </p>
                    <Button size="lg" asChild>
                      <Link to="/host/dashboard/events/new">
                        <Plus className="mr-2 h-5 w-5" />
                        Schedule New Event
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}