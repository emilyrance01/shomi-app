import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Calendar as CalendarIcon,
  MapPin,
  DollarSign,
  Users,
  Image as ImageIcon,
  Eye,
  Share2,
  Wand2,
  Tag,
  Clock,
  Repeat,
  Globe,
  Hash,
  Sparkles,
  Save,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Video
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

interface EventBuilderProps {
  host: any;
  onComplete?: (eventId: string) => void;
}

interface EventData {
  title: string;
  description: string;
  start_date: Date | undefined;
  end_date: Date | undefined;
  start_time: string;
  end_time: string;
  duration: number | '';
  location: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  max_capacity: number | '';
  ticket_price: number | '';
  currency: string;
  image_url: string;
  tags: string[];
  recurring: boolean;
  recurring_pattern: string;
  website_url: string;
  external_ticket_url: string;
  status: 'draft' | 'published';
  is_virtual: boolean;
  virtual_url: string;
}

import { EVENT_CATEGORIES as CENTRALIZED_CATEGORIES } from '@/constants/categories';

const SUGGESTED_HASHTAGS: Record<string, string[]> = {
  'music': ['#livemusic', '#concert', '#music', '#entertainment', '#performance'],
  'sports': ['#sports', '#fitness', '#game', '#competition', '#tournament'],
  'food': ['#food', '#drinks', '#dining', '#culinary', '#foodie'],
  'art': ['#art', '#culture', '#exhibition', '#gallery', '#creative'],
  'social': ['#social', '#community', '#networking', '#meetup', '#local'],
  'technology': ['#tech', '#innovation', '#digital', '#startup', '#coding'],
  'comedy': ['#comedy', '#standup', '#laughs', '#entertainment', '#show'],
};

export function EventBuilder({ host, onComplete }: EventBuilderProps) {
  const [eventData, setEventData] = useState<EventData>({
    title: '',
    description: '',
    start_date: undefined,
    end_date: undefined,
    start_time: '',
    end_time: '',
    duration: '',
    location: '',
    latitude: null,
    longitude: null,
    category: '',
    max_capacity: '',
    ticket_price: '',
    currency: 'USD',
    image_url: '',
    tags: [],
    recurring: false,
    recurring_pattern: '',
    website_url: '',
    external_ticket_url: '',
    status: 'draft',
    is_virtual: false,
    virtual_url: ''
  });

  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const { toast } = useToast();

  // Guard: if host is not loaded yet, show loading state
  if (!host?.id) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">Loading your business profile...</p>
      </Card>
    );
  }

  const steps = [
    { id: 'details', title: 'Event Details', description: 'Basic information about your event' },
    { id: 'timing', title: 'Date & Time', description: 'When will your event take place?' },
    { id: 'media', title: 'Media', description: 'Add images and links' },
    { id: 'promotion', title: 'Promotion', description: 'Help people discover your event' }
  ];

  const updateField = (field: keyof EventData, value: any) => {
    setEventData(prev => ({ ...prev, [field]: value }));
  };

  const addTag = (tag: string) => {
    if (!eventData.tags.includes(tag) && eventData.tags.length < 10) {
      updateField('tags', [...eventData.tags, tag]);
    }
  };

  const removeTag = (tag: string) => {
    updateField('tags', eventData.tags.filter(t => t !== tag));
  };

  const generateContent = async () => {
    // Mock AI content generation
    const suggestions = {
      title: eventData.category ? `Amazing ${eventData.category} Event` : 'Exciting New Event',
      description: `Join us for an unforgettable ${eventData.category?.toLowerCase()} experience! This event promises to deliver exceptional entertainment and create lasting memories. Don't miss out on this incredible opportunity to connect with fellow enthusiasts and enjoy world-class ${eventData.category?.toLowerCase()}.`,
      hashtags: SUGGESTED_HASHTAGS[eventData.category as keyof typeof SUGGESTED_HASHTAGS] || []
    };

    if (!eventData.title) updateField('title', suggestions.title);
    if (!eventData.description) updateField('description', suggestions.description);
    updateField('tags', [...new Set([...eventData.tags, ...suggestions.hashtags.slice(0, 5)])]);

    toast({
      title: "Content Generated!",
      description: "AI suggestions have been added to your event."
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file.",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 15MB)
    if (file.size > 15 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB.",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${host.id}/events/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('event-images')
        .upload(path, file, { upsert: false });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('event-images')
        .getPublicUrl(path);

      updateField('image_url', urlData.publicUrl);
      
      toast({
        title: "Image Uploaded",
        description: "Cover photo has been uploaded successfully.",
      });
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload image",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const saveDraft = async () => {
    if (!host?.id) {
      toast({ title: "Error", description: "Business profile not loaded. Please refresh the page.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      // Try to geocode location if we don't have coordinates yet
      let latitude = eventData.latitude;
      let longitude = eventData.longitude;
      
      if (eventData.location && (!latitude || !longitude)) {
        try {
          const { data: geocodeResult } = await supabase.functions.invoke('geocode-address', {
            body: { address: eventData.location }
          });
          
          if (geocodeResult?.latitude && geocodeResult?.longitude) {
            latitude = Number(geocodeResult.latitude);
            longitude = Number(geocodeResult.longitude);
            
            // Update the event data with coordinates
            setEventData(prev => ({
              ...prev,
              latitude,
              longitude
            }));
          }
        } catch (geocodeError) {
          console.error('Geocoding error for draft:', geocodeError);
          // For drafts, we don't fail if geocoding fails
        }
      }

      // Calculate end_date for drafts too
      let endDate = null;
      if (eventData.start_date) {
        endDate = new Date(eventData.start_date);
        
        if (eventData.duration && eventData.start_time) {
          // If we have duration and start time, calculate end date/time
          const [startHours, startMinutes] = eventData.start_time.split(':').map(Number);
          endDate.setHours(startHours, startMinutes, 0, 0);
          endDate.setHours(endDate.getHours() + Number(eventData.duration));
        } else if (eventData.end_time && eventData.start_time) {
          // If we have end time, use it
          const [endHours, endMinutes] = eventData.end_time.split(':').map(Number);
          endDate.setHours(endHours, endMinutes, 0, 0);
        } else {
          // Default: same day, add 2 hours to start time or end of day
          if (eventData.start_time) {
            const [startHours, startMinutes] = eventData.start_time.split(':').map(Number);
            endDate.setHours(startHours + 2, startMinutes, 0, 0);
          } else {
            endDate.setHours(23, 59, 0, 0);
          }
        }
      }

      const eventPayload = {
        host_id: host.id,
        title: eventData.title || 'Untitled Event',
        description: eventData.description,
        start_date: eventData.start_date?.toISOString(),
        end_date: endDate?.toISOString(),
        location: eventData.is_virtual ? (eventData.location || 'Virtual Event') : eventData.location,
        latitude: eventData.is_virtual ? null : latitude,
        longitude: eventData.is_virtual ? null : longitude,
        category: eventData.category,
        max_capacity: eventData.max_capacity || null,
        ticket_price: eventData.ticket_price || null,
        currency: eventData.currency,
        image_url: eventData.image_url,
        external_ticket_url: eventData.external_ticket_url,
        tags: eventData.tags,
        status: 'draft',
        approval_status: 'pending',
        event_id: `event_${Date.now()}`,
        is_virtual: eventData.is_virtual,
        virtual_url: eventData.virtual_url || null,
      };

      const { data, error } = await supabase
        .from('hosted_events')
        .insert(eventPayload)
        .select()
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error('Event was created but could not be retrieved. Please check your events list.');
      }

      toast({
        title: "Draft Saved",
        description: "Your event has been saved as a draft."
      });

      return data.id;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const publishEvent = async () => {
    if (!host?.id) {
      toast({ title: "Error", description: "Business profile not loaded. Please refresh the page.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      // Validation
      if (!eventData.title || !eventData.start_date || (!eventData.is_virtual && !eventData.location)) {
        toast({
          title: "Missing Information",
          description: eventData.is_virtual 
            ? "Please fill in the title and date before publishing."
            : "Please fill in all required fields before publishing.",
          variant: "destructive"
        });
        return;
      }

      if (eventData.is_virtual && !eventData.virtual_url) {
        toast({
          title: "Missing Virtual Link",
          description: "Please add a link for your virtual event (e.g. Zoom, Google Meet).",
          variant: "destructive"
        });
        return;
      }

      // Ensure we have coordinates for the location (skip for virtual events)
      let latitude = eventData.latitude;
      let longitude = eventData.longitude;
      
      if (!eventData.is_virtual && !latitude && !longitude) {
        try {
          const { data: geocodeResult } = await supabase.functions.invoke('geocode-address', {
            body: { address: eventData.location }
          });
          
          if (geocodeResult?.latitude && geocodeResult?.longitude) {
            latitude = Number(geocodeResult.latitude);
            longitude = Number(geocodeResult.longitude);
            
            setEventData(prev => ({
              ...prev,
              latitude,
              longitude
            }));
          } else {
            toast({
              title: "Location Issue",
              description: "Could not find coordinates for this location. Please check the address or select from suggestions.",
              variant: "destructive"
            });
            return;
          }
        } catch (geocodeError) {
          console.error('Geocoding error:', geocodeError);
          toast({
            title: "Location Issue", 
            description: "Could not validate the location. Please try again or select from address suggestions.",
            variant: "destructive"
          });
          return;
        }
      }

      // Calculate end_date based on start_date and duration
      let endDate = new Date(eventData.start_date);
      
      if (eventData.duration && eventData.start_time) {
        const [startHours, startMinutes] = eventData.start_time.split(':').map(Number);
        endDate.setHours(startHours, startMinutes, 0, 0);
        endDate.setHours(endDate.getHours() + Number(eventData.duration));
      } else if (eventData.end_time && eventData.start_time) {
        const [endHours, endMinutes] = eventData.end_time.split(':').map(Number);
        endDate.setHours(endHours, endMinutes, 0, 0);
      } else {
        if (eventData.start_time) {
          const [startHours, startMinutes] = eventData.start_time.split(':').map(Number);
          endDate.setHours(startHours + 2, startMinutes, 0, 0);
        } else {
          endDate.setHours(23, 59, 0, 0);
        }
      }

      const approvalStatus = 'approved';

      const eventPayload = {
        host_id: host.id,
        title: eventData.title,
        description: eventData.description,
        start_date: eventData.start_date.toISOString(),
        end_date: endDate.toISOString(),
        location: eventData.is_virtual ? (eventData.location || 'Virtual Event') : eventData.location,
        latitude: eventData.is_virtual ? null : latitude,
        longitude: eventData.is_virtual ? null : longitude,
        category: eventData.category,
        max_capacity: eventData.max_capacity || null,
        ticket_price: eventData.ticket_price || null,
        currency: eventData.currency,
        image_url: eventData.image_url,
        external_ticket_url: eventData.external_ticket_url,
        tags: eventData.tags,
        status: 'published',
        approval_status: approvalStatus,
        event_id: `event_${Date.now()}`,
        is_virtual: eventData.is_virtual,
        virtual_url: eventData.virtual_url || null,
      };

      const { data, error } = await supabase
        .from('hosted_events')
        .insert(eventPayload)
        .select()
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error('Event was created but could not be retrieved. Please refresh and check your events.');
      }

      toast({
        title: "Event Published!",
        description: "Your event is now live and visible to users based on their location and preferences.",
      });
      
      onComplete?.(data.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getSuggestedHashtags = () => {
    if (!eventData.category) return [];
    return SUGGESTED_HASHTAGS[eventData.category as keyof typeof SUGGESTED_HASHTAGS] || [];
  };

  const isFormValid = () => {
    return eventData.title && eventData.start_date && eventData.location;
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isStepComplete = (stepIndex: number) => {
    switch (stepIndex) {
      case 0: // Details
        return eventData.title && (eventData.is_virtual || eventData.location) && eventData.category;
      case 1: // Timing
        return eventData.start_date && eventData.start_time;
      case 2: // Media
        return true; // Optional step
      case 3: // Promotion
        return true; // Optional step
      default:
        return false;
    }
  };

  const canProceed = () => {
    return isStepComplete(currentStep);
  };

  if (preview) {
    return (
      <div className="space-y-6">
        {/* Preview Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Event Preview</h2>
            <p className="text-muted-foreground">How your event will appear to users</p>
          </div>
          <Button variant="outline" onClick={() => setPreview(false)}>
            <Eye className="h-4 w-4 mr-2" />
            Edit Event
          </Button>
        </div>

        {/* Preview Card */}
        <Card className="max-w-md mx-auto">
          {eventData.image_url && (
            <div className="h-48 bg-muted relative overflow-hidden rounded-t-lg">
              <img src={eventData.image_url} alt="Event" className="w-full h-full object-cover" />
            </div>
          )}
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <h3 className="font-bold text-lg line-clamp-2">{eventData.title || 'Event Title'}</h3>
              {eventData.ticket_price && (
                <Badge variant="secondary">
                  {eventData.currency === 'USD' ? '$' : eventData.currency}{eventData.ticket_price}
                </Badge>
              )}
            </div>
            
            {eventData.start_date && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarIcon className="h-4 w-4" />
                <span>{format(eventData.start_date, 'PPP')}</span>
              </div>
            )}
            
            {eventData.location && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{eventData.location}</span>
              </div>
            )}
            
            {eventData.description && (
              <p className="text-sm text-muted-foreground line-clamp-3">
                {eventData.description}
              </p>
            )}
            
            {eventData.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {eventData.tags.slice(0, 3).map(tag => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    #{tag.replace('#', '')}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={saveDraft} disabled={loading}>
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          <Button onClick={publishEvent} disabled={!isFormValid() || loading}>
            Publish Event
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Create New Event</h2>
          <p className="text-muted-foreground">Build your event step by step</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setPreview(true)} disabled={!eventData.title}>
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
          <Button variant="outline" onClick={generateContent}>
            <Wand2 className="h-4 w-4 mr-2" />
            AI Assist
          </Button>
        </div>
      </div>

      {/* Step Progress */}
      <div className="flex items-center justify-between mb-8">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className={cn(
              "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors",
              index < currentStep 
                ? "bg-primary text-primary-foreground" 
                : index === currentStep
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}>
              {index < currentStep ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                index + 1
              )}
            </div>
            {index < steps.length - 1 && (
              <div className={cn(
                "w-16 h-px mx-2 transition-colors",
                index < currentStep ? "bg-primary" : "bg-muted"
              )} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-xl font-semibold">{steps[currentStep].title}</h3>
          <p className="text-muted-foreground">{steps[currentStep].description}</p>
        </div>

        {/* Step 1: Event Details */}
        {currentStep === 0 && (
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Event Title *</Label>
                <Input
                  id="title"
                  value={eventData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Enter an engaging event title..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={eventData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Tell people what makes this event special..."
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category *</Label>
                  <Select value={eventData.category} onValueChange={(value) => updateField('category', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CENTRALIZED_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                  <Switch
                    checked={eventData.is_virtual}
                    onCheckedChange={(checked) => {
                      updateField('is_virtual', checked);
                      if (checked) {
                        updateField('location', '');
                        updateField('latitude', null);
                        updateField('longitude', null);
                      } else {
                        updateField('virtual_url', '');
                      }
                    }}
                  />
                </div>

                {eventData.is_virtual ? (
                  <div className="space-y-2">
                    <Label htmlFor="virtual-url">Virtual Event Link *</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="virtual-url"
                        type="url"
                        value={eventData.virtual_url}
                        onChange={(e) => updateField('virtual_url', e.target.value)}
                        placeholder="https://zoom.us/j/123456789"
                        className="pl-10"
                        required
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Paste your Zoom, Google Meet, or streaming link</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <AddressAutocomplete
                      value={eventData.location}
                      onChange={(address, coordinates) => {
                        updateField('location', address);
                        if (coordinates) {
                          updateField('latitude', coordinates[1]);
                          updateField('longitude', coordinates[0]);
                        }
                      }}
                      placeholder="Venue name or address..."
                      label="Location *"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="capacity">Max Capacity</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={eventData.max_capacity}
                    onChange={(e) => updateField('max_capacity', parseInt(e.target.value) || '')}
                    placeholder="100"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Ticket Price</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={eventData.ticket_price}
                    onChange={(e) => updateField('ticket_price', parseFloat(e.target.value) || '')}
                    placeholder="25.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select value={eventData.currency} onValueChange={(value) => updateField('currency', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                      <SelectItem value="AUD">AUD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Date & Time */}
        {currentStep === 1 && (
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !eventData.start_date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {eventData.start_date ? format(eventData.start_date, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={eventData.start_date}
                        onSelect={(date) => updateField('start_date', date)}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="start-time">Start Time *</Label>
                  <Input
                    id="start-time"
                    type="time"
                    value={eventData.start_time || ''}
                    onChange={(e) => updateField('start_time', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="end-time">End Time</Label>
                  <Input
                    id="end-time"
                    type="time"
                    value={eventData.end_time || ''}
                    onChange={(e) => updateField('end_time', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (hours)</Label>
                  <Input
                    id="duration"
                    type="number"
                    step="0.5"
                    value={eventData.duration || ''}
                    onChange={(e) => updateField('duration', parseFloat(e.target.value) || '')}
                    placeholder="2.5"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Media */}
        {currentStep === 2 && (
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <Label>Cover Photo</Label>
                <div className="space-y-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="cover-photo-input"
                    disabled={uploading}
                  />
                  <label
                    htmlFor="cover-photo-input"
                    className="block border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
                  >
                    {eventData.image_url ? (
                      <div className="space-y-3">
                        <img 
                          src={eventData.image_url} 
                          alt="Event cover" 
                          className="h-40 w-full object-cover rounded-lg mx-auto" 
                        />
                        <p className="text-sm text-muted-foreground">Click to change cover photo</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground" />
                        <div>
                          <p className="text-muted-foreground font-medium">
                            {uploading ? 'Uploading...' : 'Upload Cover Photo'}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Recommended: 1200x630px, Max: 5MB
                          </p>
                        </div>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ticket-url">Ticket Purchase Link</Label>
                  <Input
                    id="ticket-url"
                    type="url"
                    value={eventData.external_ticket_url}
                    onChange={(e) => updateField('external_ticket_url', e.target.value)}
                    placeholder="https://eventbrite.com/tickets/your-event"
                  />
                  <p className="text-xs text-muted-foreground">
                    Direct link where people can buy tickets for this event
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="website">Event Website (Optional)</Label>
                  <Input
                    id="website"
                    type="url"
                    value={eventData.website_url}
                    onChange={(e) => updateField('website_url', e.target.value)}
                    placeholder="https://yourevent.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    Additional website with more event information
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Promotion */}
        {currentStep === 3 && (
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-3">
                <Label>Tags & Hashtags</Label>
                <div className="flex flex-wrap gap-2">
                  {eventData.tags.map(tag => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => removeTag(tag)}
                    >
                      #{tag.replace('#', '')} ×
                    </Badge>
                  ))}
                </div>
                
                <Input
                  placeholder="Add tags (press Enter)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                      addTag(e.currentTarget.value.trim().replace('#', ''));
                      e.currentTarget.value = '';
                    }
                  }}
                />

                {getSuggestedHashtags().length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Suggested tags:</p>
                    <div className="flex flex-wrap gap-2">
                      {getSuggestedHashtags().map(tag => (
                        <Badge
                          key={tag}
                          variant="outline"
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                          onClick={() => addTag(tag.replace('#', ''))}
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <p className="font-medium">Promotion Tips</p>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Use 3-5 relevant hashtags for better discoverability</li>
                  <li>• Include location-based tags (e.g., #NYC, #Downtown)</li>
                  <li>• Add your event type (e.g., #LiveMusic, #Workshop)</li>
                  <li>• Share on social media after publishing</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-6 border-t">
        <Button 
          variant="outline" 
          onClick={prevStep} 
          disabled={currentStep === 0}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex gap-3">
          <Button variant="outline" onClick={saveDraft} disabled={loading}>
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          
          {currentStep === steps.length - 1 ? (
            <Button onClick={publishEvent} disabled={!isFormValid() || loading}>
              <Globe className="h-4 w-4 mr-2" />
              Publish Event
            </Button>
          ) : (
            <Button 
              onClick={nextStep} 
              disabled={!canProceed()}
              className="flex items-center gap-2"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

    </div>
  );
}