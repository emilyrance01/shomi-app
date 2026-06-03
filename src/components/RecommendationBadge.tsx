import { Badge } from '@/components/ui/badge';
import { Sparkles } from 'lucide-react';

interface RecommendationBadgeProps {
  reasons: string[];
  className?: string;
}

export function RecommendationBadge({ reasons, className = "" }: RecommendationBadgeProps) {
  if (reasons.length === 0) return null;

  return (
    <Badge 
      variant="secondary" 
      className={`bg-gradient-primary/10 text-primary border-primary/20 ${className}`}
    >
      <Sparkles className="h-3 w-3 mr-1" />
      Recommended
    </Badge>
  );
}