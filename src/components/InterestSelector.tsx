import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Check, X, ChevronDown } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/constants/categories';

interface InterestSelectorProps {
  selectedInterests: string[];
  onInterestsChange: (interests: string[]) => void;
  title?: string;
  description?: string;
  className?: string;
}

export function InterestSelector({ 
  selectedInterests, 
  onInterestsChange, 
  title = "Select Your Interests",
  description = "Choose topics you're passionate about to get personalized event recommendations",
  className = ""
}: InterestSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Debug logging to help identify issues
  console.log('InterestSelector render:', { 
    selectedInterests, 
    selectedInterestsType: typeof selectedInterests,
    eventCategoriesLength: EVENT_CATEGORIES?.length,
    eventCategoriesType: typeof EVENT_CATEGORIES
  });

  const addInterest = (categoryValue: string) => {
    if (!categoryValue) return;
    const currentInterests = selectedInterests || [];
    if (!currentInterests.includes(categoryValue)) {
      onInterestsChange([...currentInterests, categoryValue]);
    }
  };

  const removeInterest = (categoryValue: string) => {
    if (!categoryValue) return;
    const currentInterests = selectedInterests || [];
    onInterestsChange(currentInterests.filter(interest => interest !== categoryValue));
  };

  const safeSelectedInterests = selectedInterests || [];
  const safeCategories = EVENT_CATEGORIES || [];
  
  const availableCategories = safeCategories.filter(
    category => category && category.value && !safeSelectedInterests.includes(category.value)
  );

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Multi-Select Dropdown */}
        <div className="space-y-2">
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={isOpen}
                className="w-full justify-between"
              >
                <span className="truncate">
                  {safeSelectedInterests.length === 0 
                    ? "Add interests..." 
                    : `${safeSelectedInterests.length} interest${safeSelectedInterests.length === 1 ? '' : 's'} selected`
                  }
                </span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0" align="start">
              <Command key={`command-${safeSelectedInterests.length}`}>
                <CommandInput placeholder="Search interests..." className="h-9" />
                 <CommandEmpty>No interests found.</CommandEmpty>
                <CommandGroup className="max-h-64 overflow-auto">
                  {availableCategories && availableCategories.length > 0 ? availableCategories.map((category) => (
                    <CommandItem
                      key={category.id}
                      value={category.value}
                      onSelect={() => {
                        addInterest(category.value);
                        // Don't close the popover - keep it open for multiple selections
                      }}
                      className="cursor-pointer"
                    >
                      <Check className="mr-2 h-4 w-4 opacity-0" />
                      {category?.name || 'Unknown'}
                    </CommandItem>
                  )) : (
                    <CommandItem disabled>
                      Loading categories...
                    </CommandItem>
                  )}
                  {availableCategories && availableCategories.length === 0 && safeSelectedInterests.length > 0 && (
                    <CommandItem disabled>
                      All interests selected!
                    </CommandItem>
                  )}
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Selected Interests */}
        {safeSelectedInterests.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">
                Selected Interests ({safeSelectedInterests.length}):
              </p>
              {safeSelectedInterests.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onInterestsChange([])}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  Clear all
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {safeSelectedInterests.map((interestValue) => {
                const category = safeCategories.find(cat => cat && cat.value === interestValue);
                const displayName = category ? category.name : interestValue;
                
                return (
                  <Badge 
                    key={interestValue} 
                    variant="secondary" 
                    className="text-xs bg-gradient-primary/10 text-primary border-primary/20 pr-1"
                  >
                    {displayName}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-1 h-auto p-0 hover:bg-transparent"
                      onClick={() => removeInterest(interestValue)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                );
              })}
            </div>
          </div>
        )}

        {safeSelectedInterests.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No interests selected yet. Use the dropdown above to add interests.
          </p>
        )}
      </CardContent>
    </Card>
  );
}