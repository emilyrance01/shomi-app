import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Check } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/constants/categories';
import { cn } from '@/lib/utils';

interface SimpleInterestSelectorProps {
  selectedInterests: string[];
  onInterestsChange: (interests: string[]) => void;
  title?: string;
  description?: string;
  className?: string;
}

export function SimpleInterestSelector({ 
  selectedInterests = [], 
  onInterestsChange, 
  title = "Select Your Interests",
  description = "Choose topics you're passionate about to get personalized event recommendations",
  className = ""
}: SimpleInterestSelectorProps) {
  const toggleInterest = (categoryValue: string) => {
    if (!categoryValue) return;
    if (selectedInterests.includes(categoryValue)) {
      onInterestsChange(selectedInterests.filter(interest => interest !== categoryValue));
    } else {
      onInterestsChange([...selectedInterests, categoryValue]);
    }
  };

  const filteredCategories = EVENT_CATEGORIES.filter(category => 
    category?.name && category?.value
  );

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Selected Count */}
        {selectedInterests.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {selectedInterests.length} selected
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onInterestsChange([])}
              className="text-xs h-auto py-1"
            >
              Clear all
            </Button>
          </div>
        )}

        {/* Categories Grid */}
        <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto">
          {filteredCategories.map((category) => {
            const isSelected = selectedInterests.includes(category.value);
            return (
              <button
                key={category.value}
                onClick={() => toggleInterest(category.value)}
                className={cn(
                  "relative p-4 rounded-lg border-2 transition-all text-left group hover:scale-105",
                  isSelected 
                    ? "border-primary bg-primary text-primary-foreground" 
                    : "border-border hover:border-primary/50 bg-card"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium">
                    {category.name}
                  </span>
                  {isSelected && (
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                      <Check className="h-3 w-3 text-primary-foreground" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Helper Text */}
        {selectedInterests.length === 0 && (
          <p className="text-xs text-center text-muted-foreground">
            Tap categories to select your interests
          </p>
        )}
      </CardContent>
    </Card>
  );
}