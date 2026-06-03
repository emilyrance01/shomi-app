import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, MapPin, Users, Clock, UserCheck, Upload, X, Image, Video, Globe } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { EVENT_CATEGORIES } from "@/constants/categories";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";

interface Friend {
  id: string;
  display_name: string;
  avatar_url?: string;
}

export default function CreateEvent() {
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [locationCoordinates, setLocationCoordinates] = useState<[number, number] | null>(null);
  const [isVirtual, setIsVirtual] = useState(false);
  const [virtualUrl, setVirtualUrl] = useState("");
  const [category, setCategory] = useState("");
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const loadFriends = async () => {
      if (!user) return;

      try {
        // Get users that the current user follows
        const { data: followsData, error: followsError } = await supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', user.id)
          .eq('status', 'accepted');

        if (followsError) {
          console.error('Error loading follows:', followsError);
          return;
        }

        if (!followsData || followsData.length === 0) {
          setFriends([]);
          return;
        }

        // Get profile information for followed users
        const followingIds = followsData.map(follow => follow.following_id);
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url')
          .in('user_id', followingIds);

        if (profilesError) {
          console.error('Error loading profiles:', profilesError);
          return;
        }

        // Transform the data
        const friendsList = profilesData
          ?.filter(profile => profile.display_name)
          .map(profile => ({
            id: profile.user_id,
            display_name: profile.display_name || 'Unknown',
            avatar_url: profile.avatar_url,
          })) || [];

        setFriends(friendsList);
      } catch (error) {
        console.error('Error loading friends:', error);
      }
    };

    loadFriends();
  }, [user]);

  // Use centralized categories
  const categories = EVENT_CATEGORIES.map(cat => ({
    value: cat.value,
    label: cat.name
  }));

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file.",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (max 15MB)
      if (file.size > 15 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB.",
          variant: "destructive",
        });
        return;
      }

      setCoverImage(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setCoverImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeCoverImage = () => {
    setCoverImage(null);
    setCoverImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to create an event.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Create a unique event ID
      const eventId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Upload cover image if provided
      let imageUrl = null;
      if (coverImage) {
        const fileExt = coverImage.name.split('.').pop();
        const fileName = `${user.id}/${eventId}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('event-images')
          .upload(fileName, coverImage);

        if (uploadError) {
          throw new Error(`Failed to upload image: ${uploadError.message}`);
        }

        // Get the public URL
        const { data } = supabase.storage
          .from('event-images')
          .getPublicUrl(fileName);
        
        imageUrl = data.publicUrl;
      }
      
      // Combine date and time for start and end timestamps
      const startDateTime = new Date(`${startDate}T${startTime}`);
      const endDateTime = endDate && endTime ? new Date(`${endDate}T${endTime}`) : null;

      // Use coordinates from autocomplete if available, otherwise geocode
      let lat: number | null = null;
      let lon: number | null = null;
      
      if (locationCoordinates) {
        lat = locationCoordinates[1];
        lon = locationCoordinates[0];
      } else {
        // Fallback to geocoding if no coordinates from autocomplete
        try {
          const { data: geo, error: geoError } = await supabase.functions.invoke('geocode-address', {
            body: { address: location }
          });
          if (!geoError && geo?.latitude && geo?.longitude) {
            lat = Number(geo.latitude);
            lon = Number(geo.longitude);
            const placeTypes: string[] = Array.isArray(geo.place_type) ? geo.place_type : [];
            const isPrecise = placeTypes.includes('address') || placeTypes.includes('poi');
            if (!isPrecise) {
              toast({
                title: 'Location may be too broad',
                description: 'Consider adding a street number or postcode for an accurate map pin.',
              });
            }
          } else if (geoError) {
            console.warn('Geocoding failed:', geoError);
          }
        } catch (ge) {
          console.warn('Geocoding error:', ge);
        }
      }

      // Insert the event into the database
      const { error } = await supabase
        .from('user_created_events')
        .insert({
          event_id: eventId,
          creator_id: user.id,
          title,
          description,
          start_date: startDateTime.toISOString(),
          end_date: endDateTime?.toISOString() || startDateTime.toISOString(),
          location: isVirtual ? (location || 'Virtual Event') : location,
          category,
          max_capacity: null,
          is_private: true,
          image_url: imageUrl,
          latitude: isVirtual ? null : lat,
          longitude: isVirtual ? null : lon,
          is_virtual: isVirtual,
          virtual_url: virtualUrl || null,
        });

      if (error) {
        throw error;
      }

      // Add the creator as an attendee
      await supabase
        .from('event_attendees')
        .insert({
          event_id: eventId,
          user_id: user.id,
          status: 'going',
        });

      // Send invitations to selected friends
      if (selectedFriends.length > 0) {
        const invitations = selectedFriends.map(friendId => ({
          event_id: eventId,
          invited_user_id: friendId,
          invited_by_user_id: user.id,
          status: 'pending',
        }));

        const { error: inviteError } = await supabase
          .from('event_invitations')
          .insert(invitations);

        if (inviteError) {
          console.error('Error sending invitations:', inviteError);
          // Don't throw here, event was created successfully
        }
      }

      toast({
        title: "Event created successfully!",
        description: selectedFriends.length > 0 
          ? `Your private event has been created and ${selectedFriends.length} friend${selectedFriends.length === 1 ? '' : 's'} ${selectedFriends.length === 1 ? 'has' : 'have'} been invited.`
          : "Your private event has been created. You can invite friends later.",
      });

      // Navigate back to the main page
      navigate("/dashboard");
    } catch (error: any) {
      toast({
        title: "Error creating event",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-background/90 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please sign in to create an event.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/auth">
              <Button className="w-full">Sign In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-background/90">
      <div className="container max-w-2xl mx-auto px-4 py-8">
        <Card className="shadow-lg border-border/50 relative">
          <button
            onClick={() => navigate(-1)}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground z-10"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <CardHeader>
            <CardTitle className="text-2xl">Create New Event</CardTitle>
            <CardDescription>
              Create a private event and invite your friends to join you
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Cover Image Upload */}
              <div className="space-y-2">
                <Label htmlFor="cover-image">Cover Photo</Label>
                {!coverImagePreview ? (
                  <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
                    <input
                      id="cover-image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <label htmlFor="cover-image" className="cursor-pointer">
                      <div className="flex flex-col items-center space-y-2">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                        <div className="text-sm text-muted-foreground">
                          <span className="font-medium text-primary hover:text-primary/80">
                            Click to upload
                          </span>{" "}
                          or drag and drop
                        </div>
                        <p className="text-xs text-muted-foreground">
                          PNG, JPG, GIF up to 5MB
                        </p>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                      <img
                        src={coverImagePreview}
                        alt="Cover preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={removeCoverImage}
                          className="bg-white text-black hover:bg-gray-100"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                      <span>{coverImage?.name}</span>
                      <button
                        type="button"
                        onClick={removeCoverImage}
                        className="text-destructive hover:text-destructive/80"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Basic Information */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Event Title *</Label>
                  <Input
                    id="title"
                    type="text"
                    placeholder="What's your event called?"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Tell people what your event is about..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Genre *</Label>
                  <Select value={category} onValueChange={setCategory} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select event genre" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 z-50 bg-background border shadow-lg">
                      {categories.map((cat) => (
                        <SelectItem 
                          key={cat.value} 
                          value={cat.value}
                          className="cursor-pointer hover:bg-accent"
                        >
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Quick genre toggles */}
                <div className="space-y-2">
                  <Label>Quick genre</Label>
                  <ToggleGroup
                    type="single"
                    value={category}
                    onValueChange={(v) => v && setCategory(v)}
                    className="flex flex-wrap gap-2"
                  >
                    {['music','food','sports','art','social','technology'].map((key) => (
                      <ToggleGroupItem key={key} value={key} aria-label={key}>
                        {key.replace('_',' ')}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>

              </div>

              {/* Date and Time */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-base">Date & Time</Label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-date">Start Date *</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="start-time">Start Time *</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="start-time"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-date">End Date</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-time">End Time</Label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="end-time"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Virtual Event Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="flex items-center gap-3">
                  <Video className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Virtual Event</p>
                    <p className="text-xs text-muted-foreground">Online event (Zoom, Meet, etc.)</p>
                  </div>
                </div>
                <Checkbox
                  checked={isVirtual}
                  onCheckedChange={(checked) => {
                    setIsVirtual(!!checked);
                    if (checked) {
                      setLocation('');
                      setLocationCoordinates(null);
                    } else {
                      setVirtualUrl('');
                    }
                  }}
                />
              </div>

              {/* Location or Virtual Link */}
              {isVirtual ? (
                <div className="space-y-2">
                  <Label htmlFor="virtual-url">Virtual Event Link</Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="virtual-url"
                      type="url"
                      value={virtualUrl}
                      onChange={(e) => setVirtualUrl(e.target.value)}
                      placeholder="https://zoom.us/j/123456789"
                      className="pl-10"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Paste your Zoom, Google Meet, or streaming link</p>
                </div>
              ) : (
                <AddressAutocomplete
                  value={location}
                  onChange={(address, coordinates) => {
                    setLocation(address);
                    setLocationCoordinates(coordinates || null);
                  }}
                  placeholder="Where is your event happening?"
                  label="Location"
                  required
                />
              )}

              {/* Friend Selection */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 mb-2">
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-base">Invite Friends</Label>
                </div>
                
                {friends.length === 0 ? (
                  <div className="p-4 border rounded-lg text-center text-muted-foreground">
                    <p>You don't have any friends to invite yet.</p>
                    <p className="text-sm mt-1">Start following other users to invite them to events!</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                    {friends.map((friend) => (
                      <div key={friend.id} className="flex items-center space-x-3">
                        <Checkbox
                          id={`friend-${friend.id}`}
                          checked={selectedFriends.includes(friend.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedFriends(prev => [...prev, friend.id]);
                            } else {
                              setSelectedFriends(prev => prev.filter(id => id !== friend.id));
                            }
                          }}
                        />
                        <div className="flex items-center space-x-2">
                          {friend.avatar_url ? (
                            <img 
                              src={friend.avatar_url} 
                              alt={friend.display_name}
                              className="w-6 h-6 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                              <span className="text-xs text-muted-foreground">
                                {friend.display_name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          <Label 
                            htmlFor={`friend-${friend.id}`}
                            className="cursor-pointer"
                          >
                            {friend.display_name}
                          </Label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedFriends.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {selectedFriends.length} friend{selectedFriends.length === 1 ? '' : 's'} selected
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Creating event..." : "Create Event"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}