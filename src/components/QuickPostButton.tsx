import { useState } from 'react';
import { Plus, Calendar, MapPin, Image as ImageIcon, DollarSign, Video, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

export function QuickPostButton() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    date: '',
    time: '',
    location: '',
    ticketPrice: '',
    is_virtual: false,
    virtual_url: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: 'Authentication required',
        description: 'Please sign in to post events',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get host profile
      const { data: hostData } = await supabase
        .from('hosts')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!hostData) {
        toast({
          title: 'Host profile required',
          description: 'You need to create a business account first',
          variant: 'destructive',
        });
        setIsLoading(false);
        return;
      }

      // Combine date and time
      const startDateTime = new Date(`${formData.date}T${formData.time}`).toISOString();
      
      // Create event
      const { error } = await supabase
        .from('hosted_events')
        .insert({
          host_id: hostData.id,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          start_date: startDateTime,
          end_date: startDateTime,
          location: formData.is_virtual ? (formData.location || 'Virtual Event') : formData.location,
          ticket_price: formData.ticketPrice ? parseFloat(formData.ticketPrice) : null,
          event_id: `event-${Date.now()}`,
          status: 'published',
          approval_status: 'pending',
          is_virtual: formData.is_virtual,
          virtual_url: formData.virtual_url || null,
        });

      if (error) throw error;

      toast({
        title: 'Event posted!',
        description: 'Your event has been created successfully',
      });

      setOpen(false);
      setFormData({
        title: '',
        description: '',
        category: '',
        date: '',
        time: '',
        location: '',
        ticketPrice: '',
        is_virtual: false,
        virtual_url: '',
      });

      // Navigate to host dashboard
      navigate('/host/dashboard');
    } catch (error) {
      console.error('Error creating event:', error);
      toast({
        title: 'Error',
        description: 'Failed to create event. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          size="icon"
          className="h-12 w-12 rounded-full bg-gradient-primary shadow-glow hover:shadow-hover transition-all duration-300 hover:scale-110"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quick Post Event</DialogTitle>
          <DialogDescription>
            Create an event in seconds. Fill in the essentials and post!
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Event Title *</Label>
            <Input
              id="title"
              placeholder="Summer Music Festival"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Music">Music</SelectItem>
                <SelectItem value="Food & Drink">Food & Drink</SelectItem>
                <SelectItem value="Tech">Tech</SelectItem>
                <SelectItem value="Sports">Sports</SelectItem>
                <SelectItem value="Art">Art</SelectItem>
                <SelectItem value="Business">Business</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="date"
                  type="date"
                  className="pl-10"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Time *</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>
          </div>

          {/* Virtual Event Toggle */}
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div className="flex items-center gap-3">
              <Video className="h-4 w-4 text-muted-foreground" />
              <p className="text-sm font-medium">Virtual Event</p>
            </div>
            <input
              type="checkbox"
              checked={formData.is_virtual}
              onChange={(e) => setFormData({ ...formData, is_virtual: e.target.checked, ...(e.target.checked ? { location: '', virtual_url: '' } : { virtual_url: '' }) })}
              className="h-4 w-4 rounded border-border"
            />
          </div>

          {formData.is_virtual ? (
            <div className="space-y-2">
              <Label htmlFor="virtual-url">Virtual Event Link</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="virtual-url"
                  type="url"
                  value={formData.virtual_url}
                  onChange={(e) => setFormData({ ...formData, virtual_url: e.target.value })}
                  placeholder="https://zoom.us/j/123456789"
                  className="pl-10"
                />
              </div>
            </div>
          ) : (
            <AddressAutocomplete
              value={formData.location}
              onChange={(address) => {
                setFormData({ ...formData, location: address });
              }}
              placeholder="123 Main St, City"
              label="Location *"
              required
            />
          )}

          <div className="space-y-2">
            <Label htmlFor="ticketPrice">Ticket Price (optional)</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="ticketPrice"
                type="number"
                step="0.01"
                placeholder="0.00"
                className="pl-10"
                value={formData.ticketPrice}
                onChange={(e) => setFormData({ ...formData, ticketPrice: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Tell attendees what makes this event special..."
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-gradient-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Posting...' : 'Post Event'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}