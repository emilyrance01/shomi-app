import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Smartphone, Share, Plus, MoreVertical, ArrowDown, Sparkles, PartyPopper, Download } from 'lucide-react';

interface AddToHomescreenGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Platform = 'ios' | 'android' | 'desktop';

const detectPlatform = (): Platform => {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
};

const iosSteps = [
  {
    icon: Share,
    title: 'Tap the Share button',
    description: 'Look for the share icon at the bottom of Safari (square with arrow)',
  },
  {
    icon: Plus,
    title: 'Scroll & tap "Add to Home Screen"',
    description: 'Scroll down in the share menu until you see the option',
  },
  {
    icon: Sparkles,
    title: 'Tap "Add" — done!',
    description: 'Shomi will appear on your home screen like a real app',
  },
];

const androidSteps = [
  {
    icon: MoreVertical,
    title: 'Tap the menu (⋮)',
    description: 'Open the three-dot menu in your browser\'s top-right corner',
  },
  {
    icon: Download,
    title: 'Tap "Install app" or "Add to Home Screen"',
    description: 'Select the install option from the menu',
  },
  {
    icon: Sparkles,
    title: 'Confirm — you\'re set!',
    description: 'Shomi will appear on your home screen like a real app',
  },
];

const desktopSteps = [
  {
    icon: Smartphone,
    title: 'Open Shomi on your phone',
    description: 'Visit shomi-app.lovable.app in your mobile browser',
  },
  {
    icon: Share,
    title: 'Use the browser menu',
    description: 'On iPhone: tap Share → Add to Home Screen. On Android: tap ⋮ → Install app',
  },
  {
    icon: Sparkles,
    title: 'Enjoy the app experience!',
    description: 'Shomi will launch full-screen, just like a native app',
  },
];

export const AddToHomescreenGuide = ({ open, onOpenChange }: AddToHomescreenGuideProps) => {
  const [platform, setPlatform] = useState<Platform>('desktop');
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  const steps = platform === 'ios' ? iosSteps : platform === 'android' ? androidSteps : desktopSteps;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onOpenChange(false);
      setCurrentStep(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md mx-auto">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg">
              <PartyPopper className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <DialogTitle className="text-xl">Get the Shomi App! 📱</DialogTitle>
          <DialogDescription>
            Add Shomi to your home screen for the best experience — instant access, no app store needed!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Step indicators */}
          <div className="flex justify-center gap-2">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === currentStep ? 'w-8 bg-primary' : i < currentStep ? 'w-2 bg-primary/60' : 'w-2 bg-muted'
                }`}
              />
            ))}
          </div>

          {/* Current step */}
          <div className="text-center space-y-4 min-h-[140px] flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              {(() => {
                const StepIcon = steps[currentStep].icon;
                return <StepIcon className="h-7 w-7 text-primary" />;
              })()}
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-foreground text-lg">
                Step {currentStep + 1}: {steps[currentStep].title}
              </h3>
              <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                {steps[currentStep].description}
              </p>
            </div>
          </div>

          {/* Platform badge */}
          <div className="flex justify-center">
            <span className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">
              {platform === 'ios' ? '🍎 iPhone/iPad detected' : platform === 'android' ? '🤖 Android detected' : '🖥️ Open on your phone for best results'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="ghost"
            onClick={() => { onOpenChange(false); setCurrentStep(0); }}
            className="flex-1"
          >
            Maybe later
          </Button>
          <Button
            onClick={handleNext}
            className="flex-1 bg-gradient-to-r from-primary to-primary/80"
          >
            {currentStep < steps.length - 1 ? 'Next' : 'Got it! 🎉'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
