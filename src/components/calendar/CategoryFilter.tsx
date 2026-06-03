import { useState } from 'react';
import { Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getCategoryName } from '@/constants/categories';
import { cn } from '@/lib/utils';

interface CategoryFilterProps {
  selectedCategories: string[];
  onCategoryChange: (categories: string[]) => void;
  availableCategories: string[];
}

const categoryColors = {
  music: 'bg-purple-500/10 text-purple-700 border-purple-200 hover:bg-purple-500/20',
  sports: 'bg-blue-500/10 text-blue-700 border-blue-200 hover:bg-blue-500/20',
  food: 'bg-orange-500/10 text-orange-700 border-orange-200 hover:bg-orange-500/20',
  art: 'bg-pink-500/10 text-pink-700 border-pink-200 hover:bg-pink-500/20',
  business: 'bg-green-500/10 text-green-700 border-green-200 hover:bg-green-500/20',
  technology: 'bg-indigo-500/10 text-indigo-700 border-indigo-200 hover:bg-indigo-500/20',
  default: 'bg-gray-500/10 text-gray-700 border-gray-200 hover:bg-gray-500/20'
};

export function CategoryFilter({ selectedCategories, onCategoryChange, availableCategories }: CategoryFilterProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleCategory = (category: string) => {
    if (selectedCategories.includes(category)) {
      onCategoryChange(selectedCategories.filter(c => c !== category));
    } else {
      onCategoryChange([...selectedCategories, category]);
    }
  };

  const clearAll = () => {
    onCategoryChange([]);
  };

  return (
    <div className="flex items-center gap-2">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            Categories
            {selectedCategories.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 text-xs">
                {selectedCategories.length}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        
        <PopoverContent className="w-80 p-4" align="start">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Filter by Category</h3>
              {selectedCategories.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearAll}>
                  Clear All
                </Button>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              {availableCategories.map((category) => {
                const isSelected = selectedCategories.includes(category);
                const colorClass = categoryColors[category as keyof typeof categoryColors] || categoryColors.default;
                
                return (
                  <Button
                    key={category}
                    variant="outline"
                    size="sm"
                    onClick={() => toggleCategory(category)}
                    className={cn(
                      "justify-start transition-all duration-200",
                      isSelected ? colorClass : "hover:bg-accent"
                    )}
                  >
                    {getCategoryName(category)}
                  </Button>
                );
              })}
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Active filters */}
      {selectedCategories.length > 0 && (
        <div className="flex items-center gap-1 flex-wrap">
          {selectedCategories.map((category) => {
            const colorClass = categoryColors[category as keyof typeof categoryColors] || categoryColors.default;
            
            return (
              <Badge
                key={category}
                className={cn("text-xs cursor-pointer", colorClass)}
                onClick={() => toggleCategory(category)}
              >
                {getCategoryName(category)}
                <X className="h-3 w-3 ml-1" />
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
}