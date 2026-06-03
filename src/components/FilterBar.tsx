import { Music, Utensils, Trophy, Palette, Calendar, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const categories = [
  { id: 'all', name: 'All', icon: Calendar, color: 'bg-gradient-primary' },
  { id: 'music', name: 'Music', icon: Music, color: 'bg-gradient-secondary' },
  { id: 'food', name: 'Food & Drink', icon: Utensils, color: 'bg-gradient-accent' },
  { id: 'sports', name: 'Sports', icon: Trophy, color: 'bg-gradient-primary' },
  { id: 'art', name: 'Art & Culture', icon: Palette, color: 'bg-gradient-secondary' },
  { id: 'social', name: 'Social', icon: Users, color: 'bg-gradient-accent' },
];

interface FilterBarProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function FilterBar({ 
  selectedCategory, 
  onCategoryChange, 
  searchQuery, 
  onSearchChange 
}: FilterBarProps) {
  return (
    <div className="space-y-4 p-4 bg-card/50 backdrop-blur-sm rounded-lg border">
      {/* Search Bar */}
      <div className="relative">
        
        <Input
          type="text"
          placeholder="Search events..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary transition-colors"
        />
      </div>

      {/* Category Filters */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">Categories</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => {
            const IconComponent = category.icon;
            const isSelected = selectedCategory === category.id;
            
            return (
              <Button
                key={category.id}
                variant="ghost"
                size="sm"
                onClick={() => onCategoryChange(category.id)}
                className={`transition-all duration-300 hover:scale-105 ${
                  isSelected
                    ? `${category.color} text-white shadow-hover`
                    : 'bg-background/60 hover:bg-background/80 text-foreground'
                }`}
              >
                <IconComponent className="h-4 w-4 mr-2" />
                {category.name}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Active Filters Display */}
      {(selectedCategory !== 'all' || searchQuery) && (
        <div className="flex items-center space-x-2 pt-2 border-t border-border/30">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {selectedCategory !== 'all' && (
            <Badge 
              variant="secondary" 
              className="bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer"
              onClick={() => onCategoryChange('all')}
            >
              {categories.find(c => c.id === selectedCategory)?.name}
              <span className="ml-1">×</span>
            </Badge>
          )}
          {searchQuery && (
            <Badge 
              variant="secondary" 
              className="bg-accent/10 text-accent hover:bg-accent/20 cursor-pointer"
              onClick={() => onSearchChange('')}
            >
              "{searchQuery}"
              <span className="ml-1">×</span>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}