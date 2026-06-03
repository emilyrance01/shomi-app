import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Upload, 
  MapPin, 
  Link as LinkIcon, 
  Tag, 
  Users, 
  ArrowRight, 
  ArrowLeft,
  Camera,
  Globe,
  Instagram,
  Facebook,
  Music
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface OnboardingFlowProps {
  host: any;
  onComplete: () => void;
}

interface OnboardingData {
  logo: string;
  coverImage: string;
  bio: string;
  location: string;
  website: string;
  instagram: string;
  facebook: string;
  categories: string[];
  contactEmail: string;
  contactPhone: string;
}

const STEP_TITLES = [
  'Welcome to Shomi Business',
  'Add Your Branding', 
  'Tell Your Story',
  'Connect Your Socials',
  'Choose Categories',
  'Complete Setup'
];

const BUSINESS_CATEGORIES = [
  'Music', 'Sports', 'Art & Culture', 'Food & Drink', 'Markets', 
  'Nightlife', 'Family', 'Business', 'Education', 'Health & Wellness',
  'Technology', 'Community', 'Festivals', 'Theatre', 'Comedy'
];

export function OnboardingFlow({ host, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    logo: '',
    coverImage: '',
    bio: '',
    location: '',
    website: '',
    instagram: '',
    facebook: '',
    categories: [],
    contactEmail: host?.business_email || '',
    contactPhone: host?.business_phone || ''
  });
  const [loading, setLoading] = useState(false);
const { toast } = useToast();

  // File inputs for logo and cover image
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoClick = () => logoInputRef.current?.click();
  const handleCoverClick = () => coverInputRef.current?.click();

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast({ title: 'Uploading logo...' });
      const ext = file.name.split('.').pop() || 'png';
      const path = `${host.id}/logo.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('Logos')
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('Logos').getPublicUrl(path);
      updateData('logo', urlData.publicUrl);
      toast({ title: 'Logo uploaded' });
    } catch (err: any) {
      console.error('Logo upload failed:', err);
      toast({ title: 'Upload failed', description: err.message || 'Could not upload logo', variant: 'destructive' });
    }
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast({ title: 'Uploading cover image...' });
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${host.id}/cover.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('event-images')
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('event-images').getPublicUrl(path);
      updateData('coverImage', urlData.publicUrl);
      toast({ title: 'Cover image uploaded' });
    } catch (err: any) {
      console.error('Cover upload failed:', err);
      toast({ title: 'Upload failed', description: err.message || 'Could not upload cover image', variant: 'destructive' });
    }
  };

  const progress = ((step + 1) / STEP_TITLES.length) * 100;

  const updateData = (field: keyof OnboardingData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const toggleCategory = (category: string) => {
    const newCategories = data.categories.includes(category)
      ? data.categories.filter(c => c !== category)
      : [...data.categories, category];
    updateData('categories', newCategories);
  };

  const handleNext = () => {
    if (step < STEP_TITLES.length - 1) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      // Update host profile with onboarding data
      const { error } = await supabase
        .from('hosts')
        .update({
          description: data.bio,
          website_url: data.website,
          social_media_handles: {
            instagram: data.instagram,
            facebook: data.facebook
          },
          genres: data.categories,
          business_address: data.location,
          business_phone: data.contactPhone,
          business_email: data.contactEmail
        })
        .eq('id', host.id);

      if (error) throw error;

      toast({
        title: "Profile Complete!",
        description: "Your business profile has been set up successfully."
      });

      onComplete();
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

  const isStepValid = () => {
    switch (step) {
      case 0: return true;
      case 1: return true; // Logo/branding is optional
      case 2: return data.bio.length > 20;
      case 3: return true; // Social links are optional
      case 4: return data.categories.length >= 2;
      case 5: return data.contactEmail && data.location;
      default: return false;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl mx-auto bg-card/95 backdrop-blur-sm border-border/50">
        <CardHeader className="text-center pb-2">
          <div className="mb-4">
            <Progress value={progress} className="w-full h-2" />
            <p className="text-sm text-muted-foreground mt-2">
              Step {step + 1} of {STEP_TITLES.length}
            </p>
          </div>
          <CardTitle className="text-2xl font-bold">{STEP_TITLES[step]}</CardTitle>
          <CardDescription>
            {step === 0 && "Let's set up your business profile to attract more customers"}
            {step === 1 && "Upload your logo and cover image to make your profile stand out"}
            {step === 2 && "Write a compelling description that tells customers who you are"}
            {step === 3 && "Connect your social media to build trust and credibility"}
            {step === 4 && "Select categories that best describe your business"}
            {step === 5 && "Final details to complete your professional profile"}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          {/* Step 0: Welcome */}
          {step === 0 && (
            <div className="text-center space-y-6">
              <div className="bg-primary/10 rounded-full w-20 h-20 mx-auto flex items-center justify-center">
                <Music className="h-10 w-10 text-primary" />
              </div>
              <div className="space-y-3">
                <h3 className="text-xl font-semibold">Welcome, {host?.contact_person}!</h3>
                <p className="text-muted-foreground max-w-lg mx-auto">
                  You're just a few steps away from creating a professional business profile 
                  that will help customers discover and connect with your events.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto text-left">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Professional profile page
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Event management tools
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Analytics & insights
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Promotion features
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Branding */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Business Logo</Label>
                  <input type="file" accept="image/*" ref={logoInputRef} className="hidden" onChange={handleLogoChange} />
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer" onClick={handleLogoClick} role="button" aria-label="Upload business logo">
                    {data.logo ? (
                      <img src={data.logo} alt="Logo" className="h-16 w-16 mx-auto rounded-lg object-cover" />
                    ) : (
                      <>
                        <Camera className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">Upload Logo</p>
                        <p className="text-xs text-muted-foreground">Recommended: 512x512px</p>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label>Cover Image</Label>
                  <input type="file" accept="image/*" ref={coverInputRef} className="hidden" onChange={handleCoverChange} />
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer" onClick={handleCoverClick} role="button" aria-label="Upload cover image">
                    {data.coverImage ? (
                      <img src={data.coverImage} alt="Cover" className="h-16 w-full mx-auto rounded-lg object-cover" />
                    ) : (
                      <>
                        <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">Upload Cover</p>
                        <p className="text-xs text-muted-foreground">Recommended: 1200x400px</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Don't have images ready? You can skip this step and add them later.
              </p>
            </div>
          )}

          {/* Step 2: Bio */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bio">Business Description *</Label>
                <Textarea
                  id="bio"
                  value={data.bio}
                  onChange={(e) => updateData('bio', e.target.value)}
                  placeholder="Tell customers about your business, what makes you unique, and what they can expect from your events..."
                  rows={6}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  {data.bio.length}/500 characters (minimum 20 required)
                </p>
              </div>
              <div className="bg-muted/30 rounded-lg p-4">
                <p className="text-sm font-medium mb-2">💡 Pro Tips:</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Mention your specialty or unique selling point</li>
                  <li>• Include your experience and background</li>
                  <li>• Describe the atmosphere customers can expect</li>
                  <li>• Add any awards or notable achievements</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step 3: Social Media */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="website"
                      type="url"
                      value={data.website}
                      onChange={(e) => updateData('website', e.target.value)}
                      placeholder="https://yourbusiness.com"
                      className="pl-10"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="instagram">Instagram</Label>
                  <div className="relative">
                    <Instagram className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="instagram"
                      value={data.instagram}
                      onChange={(e) => updateData('instagram', e.target.value)}
                      placeholder="@yourbusiness"
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="facebook">Facebook</Label>
                <div className="relative">
                  <Facebook className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="facebook"
                    value={data.facebook}
                    onChange={(e) => updateData('facebook', e.target.value)}
                    placeholder="facebook.com/yourbusiness"
                    className="pl-10"
                  />
                </div>
              </div>
              
              <div className="bg-muted/30 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  Social links help build trust with customers and provide additional ways for them to discover your events.
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Categories */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-4">
                  Select at least 2 categories that best describe your business. This helps customers find you more easily.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BUSINESS_CATEGORIES.map(category => (
                    <Badge
                      key={category}
                      variant={data.categories.includes(category) ? 'default' : 'outline'}
                      className="cursor-pointer justify-center py-2 transition-all hover:scale-105"
                      onClick={() => toggleCategory(category)}
                    >
                      {category}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Selected: {data.categories.length}/15 categories
                </p>
              </div>
            </div>
          )}

          {/* Step 5: Final Details */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email *</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={data.contactEmail}
                    onChange={(e) => updateData('contactEmail', e.target.value)}
                    placeholder="contact@yourbusiness.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Phone Number</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={data.contactPhone}
                    onChange={(e) => updateData('contactPhone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <AddressAutocomplete
                  value={data.location}
                  onChange={(address) => updateData('location', address)}
                  placeholder="123 Business St, City, State 12345"
                  label="Business Location *"
                />
              </div>
              
              <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <CheckCircle className="h-4 w-4" />
                  <p className="text-sm font-medium">Almost done!</p>
                </div>
                <p className="text-sm text-green-600 dark:text-green-300 mt-1">
                  Click "Complete Setup" to finish creating your professional business profile.
                </p>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 border-t">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 0}
              className="w-full sm:w-auto"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            
            {step < STEP_TITLES.length - 1 ? (
              <Button
                onClick={handleNext}
                disabled={!isStepValid()}
                className="w-full sm:w-auto"
              >
                Continue
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button
                onClick={handleComplete}
                disabled={!isStepValid() || loading}
                className="w-full sm:w-auto bg-gradient-primary"
              >
                Complete Setup
                <CheckCircle className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}