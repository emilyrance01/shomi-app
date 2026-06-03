import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Camera, Loader2 } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/constants/categories';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

interface EditEventDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  userId: string;
  initialData: {
    title: string;
    description: string;
    location: string;
    startDate: string;
    endDate: string;
    category: string;
    imageUrl: string;
    maxCapacity: number | null;
    ticketPrice: number | null;
    externalTicketUrl: string;
  };
  onSaved: (updated: Record<string, any>) => void;
}

export function EditEventDetailsModal({
  open,
  onOpenChange,
  eventId,
  userId,
  initialData,
  onSaved,
}: EditEventDetailsModalProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState(initialData.title);
  const [description, setDescription] = useState(initialData.description);
  const [location, setLocation] = useState(initialData.location);
  const [startDate, setStartDate] = useState(initialData.startDate);
  const [endDate, setEndDate] = useState(initialData.endDate);
  const [category, setCategory] = useState(initialData.category);
  const [imageUrl, setImageUrl] = useState(initialData.imageUrl);
  const [maxCapacity, setMaxCapacity] = useState<string>(initialData.maxCapacity?.toString() || '');
  const [ticketPrice, setTicketPrice] = useState<string>(initialData.ticketPrice?.toString() || '');
  const [externalTicketUrl, setExternalTicketUrl] = useState(initialData.externalTicketUrl);

  // Reset form when modal opens with fresh data
  useEffect(() => {
    if (open) {
      setTitle(initialData.title);
      setDescription(initialData.description);
      setLocation(initialData.location);
      setStartDate(initialData.startDate);
      setEndDate(initialData.endDate);
      setCategory(initialData.category);
      setImageUrl(initialData.imageUrl);
      setMaxCapacity(initialData.maxCapacity?.toString() || '');
      setTicketPrice(initialData.ticketPrice?.toString() || '');
      setExternalTicketUrl(initialData.externalTicketUrl);
    }
  }, [open, initialData]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file', description: 'Please select an image file.', variant: 'destructive' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Please select an image smaller than 15MB.', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${eventId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('event-images')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('event-images')
        .getPublicUrl(fileName);

      setImageUrl(publicUrl);
      toast({ title: 'Image uploaded', description: 'Your new event image is ready.' });
    } catch (err) {
      console.error('Image upload failed', err);
      toast({ title: 'Upload failed', description: 'Could not upload image. Try again.', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !startDate || !endDate) {
      toast({ title: 'Missing fields', description: 'Title, location, and dates are required.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      // Geocode the location
      let latitude: number | null = null;
      let longitude: number | null = null;
      try {
        const { data: geo } = await supabase.functions.invoke('geocode-address', { body: { address: location } });
        if (geo?.latitude && geo?.longitude) {
          latitude = Number(geo.latitude);
          longitude = Number(geo.longitude);
        }
      } catch { /* ignore geocode failure */ }

      const updatePayload: Record<string, any> = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        category: category || null,
        image_url: imageUrl || null,
        max_capacity: maxCapacity ? parseInt(maxCapacity) : null,
        ticket_price: ticketPrice ? parseFloat(ticketPrice) : null,
        external_ticket_url: externalTicketUrl.trim() || null,
        latitude,
        longitude,
      };

      const { error } = await supabase
        .from('user_created_events')
        .update(updatePayload)
        .eq('event_id', eventId)
        .eq('creator_id', userId);

      if (error) throw error;

      toast({ title: 'Event updated', description: 'Your changes have been saved and guests will be notified.' });
      onSaved(updatePayload);
      onOpenChange(false);
    } catch (err) {
      console.error('Save failed', err);
      toast({ title: 'Save failed', description: 'Could not save your changes.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Cover image */}
          <div className="space-y-2">
            <Label>Cover Image</Label>
            <div className="relative">
              {imageUrl ? (
                <img src={imageUrl} alt="Event cover" className="w-full h-40 object-cover rounded-lg" />
              ) : (
                <div className="w-full h-40 bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
                  No image
                </div>
              )}
              <label className="absolute bottom-2 right-2 cursor-pointer">
                <div className="bg-background/80 backdrop-blur rounded-full p-2 hover:bg-background transition-colors">
                  {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                </div>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </label>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input id="edit-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Event title" />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Description</Label>
            <Textarea id="edit-desc" value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder="Describe your event..." />
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <AddressAutocomplete
              value={location}
              onChange={(address) => setLocation(address)}
              placeholder="Event address"
              label="Location"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-start">Start Date & Time</Label>
              <Input id="edit-start" type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-end">End Date & Time</Label>
              <Input id="edit-end" type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {EVENT_CATEGORIES.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Capacity & Price */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-capacity">Max Capacity</Label>
              <Input id="edit-capacity" type="number" value={maxCapacity} onChange={e => setMaxCapacity(e.target.value)} placeholder="Optional" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-price">Ticket Price</Label>
              <Input id="edit-price" type="number" step="0.01" value={ticketPrice} onChange={e => setTicketPrice(e.target.value)} placeholder="Free" />
            </div>
          </div>

          {/* External ticket URL */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-ticket-url">Ticket URL</Label>
            <Input id="edit-ticket-url" value={externalTicketUrl} onChange={e => setExternalTicketUrl(e.target.value)} placeholder="https://..." />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
