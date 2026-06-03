import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SimpleInterestSelector } from '@/components/SimpleInterestSelector';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, MapPin, Sparkles, User, ChevronRight, Check } from 'lucide-react';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { AddToHomescreenGuide } from '@/components/AddToHomescreenGuide';

const Onboarding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('');
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [showHomescreenGuide, setShowHomescreenGuide] = useState(false);

  // Prefill display name from email
  useEffect(() => {
    if (user?.email) {
      setDisplayName(user.email.split('@')[0]);
    }
  }, [user]);

  const handleLocationSelect = (address: string, coordinates?: [number, number]) => {
    setLocation(address);
    if (coordinates) {
      setLocationCoords({ lat: coordinates[1], lng: coordinates[0] });
    }
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleComplete = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Update profile
      await supabase
        .from('profiles')
        .update({
          display_name: displayName || user.email?.split('@')[0],
          location: location,
          interests: selectedInterests,
        })
        .eq('user_id', user.id);

      // Update or create preferences
      const { data: existingPrefs } = await supabase
        .from('user_preferences')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (existingPrefs) {
        await supabase
          .from('user_preferences')
          .update({
            location: location,
            latitude: locationCoords?.lat,
            longitude: locationCoords?.lng,
            interests: selectedInterests,
            genres: selectedInterests,
          })
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('user_preferences')
          .insert({
            user_id: user.id,
            location: location,
            latitude: locationCoords?.lat,
            longitude: locationCoords?.lng,
            interests: selectedInterests,
            genres: selectedInterests,
            max_distance_km: 25,
          });
      }

      toast({
        title: "You're all set! 🎉",
        description: "Let's find some amazing events for you.",
      });

      // Show the homescreen guide before navigating
      setShowHomescreenGuide(true);
    } catch (error) {
      console.error('Onboarding error:', error);
      toast({
        title: "Something went wrong",
        description: "Don't worry, you can update these settings later.",
        variant: "destructive",
      });
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { number: 1, title: 'Profile', icon: User },
    { number: 2, title: 'Location', icon: MapPin },
    { number: 3, title: 'Interests', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <img src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" alt="Shomi" className="h-10 sm:h-12 mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Welcome to Shomi!</h1>
          <p className="text-muted-foreground">Let's personalize your experience</p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center items-center gap-2">
          {steps.map((s, index) => (
            <div key={s.number} className="flex items-center">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  step >= s.number 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {step > s.number ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <s.icon className="h-5 w-5" />
                )}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-8 h-1 mx-1 rounded transition-colors ${
                  step > s.number ? 'bg-primary' : 'bg-muted'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Content Card */}
        <Card className="bg-card/60 backdrop-blur-sm border-border/30">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">
              {step === 1 && "What should we call you?"}
              {step === 2 && "Where are you based?"}
              {step === 3 && "What are you into?"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Choose a display name for your profile"}
              {step === 2 && "We'll show you events happening nearby"}
              {step === 3 && "Select interests to get personalized recommendations"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Display Name */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="Your name or nickname"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="text-center text-lg"
                    autoFocus
                  />
                </div>
              </div>
            )}

            {/* Step 2: Location */}
            {step === 2 && (
              <div className="space-y-4">
                <AddressAutocomplete
                  value={location}
                  onChange={handleLocationSelect}
                  placeholder="Search for your city..."
                />
                <p className="text-sm text-muted-foreground text-center">
                  This helps us show you relevant events in your area
                </p>
              </div>
            )}

            {/* Step 3: Interests */}
            {step === 3 && (
              <div className="space-y-4">
                <SimpleInterestSelector
                  selectedInterests={selectedInterests}
                  onInterestsChange={setSelectedInterests}
                  title="Pick your interests"
                  description="Select what you're into"
                />
                <p className="text-sm text-muted-foreground text-center">
                  Selected: {selectedInterests.length}/10
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="flex-1"
                disabled={loading}
              >
                Skip
              </Button>
              <Button
                onClick={handleNext}
                className="flex-1 bg-gradient-primary"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : step === 3 ? (
                  "Let's Go!"
                ) : (
                  <>
                    Continue
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Skip all */}
        <div className="text-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip for now, I'll set this up later
          </button>
        </div>

        <AddToHomescreenGuide 
          open={showHomescreenGuide} 
          onOpenChange={(open) => {
            setShowHomescreenGuide(open);
            if (!open) navigate('/dashboard');
          }} 
        />
      </div>
    </div>
  );
};

export default Onboarding;
