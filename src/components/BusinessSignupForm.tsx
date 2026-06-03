import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SimpleInterestSelector } from '@/components/SimpleInterestSelector';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, Building2, Music, Users, Mic, Star } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface BusinessSignupData {
  // Basic Info
  contactPerson: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  
  // Business Details
  businessType: 'venue' | 'band' | 'team' | 'host' | '';
  businessCategory: 'venues' | 'organisers' | 'artists' | 'community' | 'markets' | '';
  description: string;
  websiteUrl: string;
  capacity: number | '';
  priceRange: string;
  
  // Categories & Features
  genres: string[];
  targetAudience: string[];
  venueFeatures: string[];
  
  // Social Media
  socialMedia: {
    instagram: string;
    facebook: string;
    tiktok: string;
    twitter: string;
  };
}

interface BusinessSignupFormProps {
  onSubmit: (data: BusinessSignupData) => Promise<void>;
  loading: boolean;
  onBack: () => void;
}

const BUSINESS_TYPES = [
  { 
    value: 'venues', 
    label: 'Venues', 
    description: 'Concert halls, clubs, bars, restaurants',
    icon: Building2 
  },
  { 
    value: 'organisers', 
    label: 'Organisers / Promoters', 
    description: 'Event organisers, promoters, production teams',
    icon: Users 
  },
  { 
    value: 'artists', 
    label: 'Artists / Performers / Speakers / Athletes', 
    description: 'Musicians, performers, speakers, athletes',
    icon: Mic 
  },
  { 
    value: 'community', 
    label: 'Community & Cultural Groups', 
    description: 'Community organisations, cultural associations',
    icon: Users 
  },
  { 
    value: 'markets', 
    label: 'Markets / Exhibitors', 
    description: 'Market organisers, vendors, exhibitors',
    icon: Star 
  }
];

const VENUE_FEATURES = [
  'Sound System', 'Lighting Equipment', 'Stage', 'Bar Service', 'Kitchen', 
  'Parking', 'Wheelchair Accessible', 'Outdoor Space', 'VIP Area', 'Security',
  'Photography Equipment', 'Live Streaming Setup', 'Dance Floor', 'Green Room',
  'Merchandise Space'
];

const TARGET_AUDIENCES = [
  '18-25', '25-35', '35-50', '50+', 'Families', 'Students', 'Professionals',
  'Tourists', 'Locals', 'Music Lovers', 'Foodies', 'Party Goers', 'Art Enthusiasts'
];

const PRICE_RANGES = [
  'Free', '$1-$25', '$25-$50', '$50-$100', '$100-$200', '$200+'
];

export default function BusinessSignupForm({ onSubmit, loading, onBack }: BusinessSignupFormProps) {
  const [step, setStep] = useState(0); // 0: Business Type, 1: Basic Info, 2: Details, 3: Categories
  const [data, setData] = useState<BusinessSignupData>({
    contactPerson: '',
    businessName: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    businessType: '',
    businessCategory: '',
    description: '',
    websiteUrl: '',
    capacity: '',
    priceRange: '',
    genres: [],
    targetAudience: [],
    venueFeatures: [],
    socialMedia: {
      instagram: '',
      facebook: '',
      tiktok: '',
      twitter: ''
    }
  });

  const updateData = (field: keyof BusinessSignupData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }));
  };

  const updateSocialMedia = (platform: string, value: string) => {
    setData(prev => ({
      ...prev,
      socialMedia: { ...prev.socialMedia, [platform]: value }
    }));
  };

  const toggleArrayItem = (array: string[], item: string, setter: (items: string[]) => void) => {
    const newArray = array.includes(item)
      ? array.filter(i => i !== item)
      : [...array, item];
    setter(newArray);
  };

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
    else onBack();
  };

  const handleSubmit = async () => {
    const submitData = {
      ...data,
      businessType: mapCategoryToBusinessType(data.businessCategory),
    } as BusinessSignupData;
    
    try {
      // Submit application first
      const { data: applicationData, error } = await supabase
        .from('host_applications')
        .insert({
          organisation_name: submitData.businessName,
          contact_person: submitData.contactPerson,
          business_email: submitData.businessEmail,
          business_phone: submitData.businessPhone,
          business_address: submitData.businessAddress,
          business_type: submitData.businessType === '' ? 'venue' : submitData.businessType,
          genres: submitData.genres,
          description: submitData.description,
          website_url: submitData.websiteUrl,
          social_media_handles: submitData.socialMedia,
          capacity: typeof submitData.capacity === 'number' ? submitData.capacity : null,
          venue_features: submitData.venueFeatures,
          target_audience: submitData.targetAudience,
          price_range: submitData.priceRange,
        })
        .select()
        .single();

      if (error) throw error;

      // Send notification emails
      if (applicationData) {
        try {
          await supabase.functions.invoke('send-business-application-notification', {
            body: {
              applicationId: applicationData.id,
              organizationName: submitData.businessName,
              contactPerson: submitData.contactPerson,
              businessEmail: submitData.businessEmail,
              businessPhone: submitData.businessPhone,
              businessAddress: submitData.businessAddress,
              businessType: submitData.businessType
            }
          });
        } catch (emailError) {
          console.warn('Failed to send notification emails:', emailError);
          // Don't fail the application if email fails
        }
      }

      await onSubmit(submitData);
    } catch (error) {
      console.error('Application submission failed:', error);
      throw error;
    }
  };

  const isStepValid = () => {
    switch (step) {
      case 0: return data.businessCategory !== '';
      case 1: return data.contactPerson && data.businessName && data.businessEmail;
      case 2: return data.description;
      case 3: return data.genres.length > 0;
      default: return false;
    }
  };

  const getStepTitle = () => {
    switch (step) {
      case 0: return 'Business Type';
      case 1: return 'Basic Information';
      case 2: return 'Business Details';
      case 3: return 'Categories & Audience';
      default: return '';
    }
  };

  const getBusinessTypeDescription = () => {
    const type = BUSINESS_TYPES.find(t => t.value === data.businessCategory);
    return type ? type.description : '';
  };

  const getSelectedCategoryLabel = () => {
    const type = BUSINESS_TYPES.find(t => t.value === data.businessCategory);
    return type ? type.label : 'business';
  };

  const mapCategoryToBusinessType = (category: string): 'venue' | 'band' | 'team' | 'host' | '' => {
    switch (category) {
      case 'venues': return 'venue';
      case 'artists': return 'band';
      case 'organisers': return 'team';
      case 'markets': return 'team';
      case 'community': return 'host';
      default: return '';
    }
  };

  return (
    <Card className="bg-card/60 backdrop-blur-sm border-border/30">
      <CardHeader className="space-y-3 px-4 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="text-xl sm:text-2xl font-bold">{getStepTitle()}</CardTitle>
          <div className="text-sm text-muted-foreground font-medium">
            Step {step + 1} of 4
          </div>
        </div>
        <CardDescription className="text-sm sm:text-base leading-relaxed">
          {step === 0 && 'What type of business are you registering?'}
          {step === 1 && 'Tell us about your business basics'}
          {step === 2 && `Provide more details about your ${getSelectedCategoryLabel()}`}
          {step === 3 && 'Help users find you with relevant categories'}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="px-4 pb-6 space-y-6">
        {/* Step 0: Business Type Selection */}
        {step === 0 && (
          <div className="space-y-3">
            <div className="grid gap-3">
              {BUSINESS_TYPES.map((type) => {
                const Icon = type.icon;
                return (
                  <Button
                    key={type.value}
                    variant={data.businessCategory === type.value ? 'default' : 'outline'}
                    className="w-full h-auto p-3 sm:p-4 flex items-start space-x-3 justify-start text-left min-h-[70px] max-w-full"
                    onClick={() => updateData('businessCategory', type.value)}
                  >
                    <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <div className="font-semibold text-sm leading-tight mb-1 truncate">{type.label}</div>
                      <div className="text-xs text-muted-foreground leading-tight break-words">{type.description}</div>
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 1: Basic Information */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactPerson">Contact Person *</Label>
                <Input
                  id="contactPerson"
                  value={data.contactPerson}
                  onChange={(e) => updateData('contactPerson', e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name *</Label>
                <Input
                  id="businessName"
                  value={data.businessName}
                  onChange={(e) => updateData('businessName', e.target.value)}
                  placeholder="Your Business"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="businessEmail">Business Email *</Label>
              <Input
                id="businessEmail"
                type="email"
                value={data.businessEmail}
                onChange={(e) => updateData('businessEmail', e.target.value)}
                placeholder="contact@yourbusiness.com"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="businessPhone">Phone Number</Label>
                <Input
                  id="businessPhone"
                  type="tel"
                  value={data.businessPhone}
                  onChange={(e) => updateData('businessPhone', e.target.value)}
                  placeholder="+61 4XX XXX XXX"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="websiteUrl">Website</Label>
                <Input
                  id="websiteUrl"
                  type="url"
                  value={data.websiteUrl}
                  onChange={(e) => updateData('websiteUrl', e.target.value)}
                  placeholder="https://yourbusiness.com"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="businessAddress">Address</Label>
              <Input
                id="businessAddress"
                value={data.businessAddress}
                onChange={(e) => updateData('businessAddress', e.target.value)}
                placeholder="123 Business St, Sydney NSW"
              />
            </div>
          </div>
        )}

        {/* Step 2: Business Details */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={data.description}
                onChange={(e) => updateData('description', e.target.value)}
                placeholder={`Tell us about your ${getSelectedCategoryLabel()}...`}
                rows={4}
                required
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(mapCategoryToBusinessType(data.businessCategory) === 'venue' || mapCategoryToBusinessType(data.businessCategory) === 'team') && (
                <div className="space-y-2">
                  <Label htmlFor="capacity">Capacity</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={data.capacity}
                    onChange={(e) => updateData('capacity', parseInt(e.target.value) || '')}
                    placeholder="300"
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="priceRange">Typical Price Range</Label>
                <Select value={data.priceRange} onValueChange={(value) => updateData('priceRange', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRICE_RANGES.map(range => (
                      <SelectItem key={range} value={range}>{range}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Social Media */}
            <div className="space-y-2">
              <Label>Social Media</Label>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Instagram handle"
                  value={data.socialMedia.instagram}
                  onChange={(e) => updateSocialMedia('instagram', e.target.value)}
                />
                <Input
                  placeholder="Facebook page"
                  value={data.socialMedia.facebook}
                  onChange={(e) => updateSocialMedia('facebook', e.target.value)}
                />
                <Input
                  placeholder="TikTok handle"
                  value={data.socialMedia.tiktok}
                  onChange={(e) => updateSocialMedia('tiktok', e.target.value)}
                />
                <Input
                  placeholder="Twitter handle"
                  value={data.socialMedia.twitter}
                  onChange={(e) => updateSocialMedia('twitter', e.target.value)}
                />
              </div>
            </div>

            {/* Venue Features */}
            {mapCategoryToBusinessType(data.businessCategory) === 'venue' && (
              <div className="space-y-2">
                <Label>Venue Features</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VENUE_FEATURES.map(feature => (
                    <Badge
                      key={feature}
                      variant={data.venueFeatures.includes(feature) ? 'default' : 'outline'}
                      className="cursor-pointer justify-center"
                      onClick={() => toggleArrayItem(data.venueFeatures, feature, 
                        (items) => updateData('venueFeatures', items))}
                    >
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Categories & Audience */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <SimpleInterestSelector
                selectedInterests={data.genres}
                onInterestsChange={(genres) => updateData('genres', genres)}
                title="Genres & Categories *"
                description="Select the genres and event types you specialize in"
                className="border-0 shadow-none bg-transparent"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Target Audience</Label>
              <p className="text-sm text-muted-foreground">Who typically attends your events?</p>
               <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TARGET_AUDIENCES.map(audience => (
                  <Badge
                    key={audience}
                    variant={data.targetAudience.includes(audience) ? 'default' : 'outline'}
                    className="cursor-pointer justify-center"
                    onClick={() => toggleArrayItem(data.targetAudience, audience,
                      (items) => updateData('targetAudience', items))}
                  >
                    {audience}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-4 border-t border-border/50">
          <Button 
            variant="outline" 
            onClick={handleBack} 
            disabled={loading} 
            className="w-full sm:w-auto min-h-[44px] text-sm"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            {step === 0 ? 'Back to Personal' : 'Back'}
          </Button>
          
          {step < 3 ? (
            <Button 
              onClick={handleNext}
              disabled={!isStepValid() || loading}
              className="bg-gradient-primary w-full sm:w-auto min-h-[44px] text-sm font-medium"
            >
              Continue
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!isStepValid() || loading}
              className="bg-gradient-primary w-full sm:w-auto min-h-[44px] text-sm font-medium"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Application
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}