import { Calendar, List, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ViewType = 'agenda' | 'month' | 'week';

interface ViewToggleProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

export function ViewToggle({ currentView, onViewChange }: ViewToggleProps) {
  const views = [
    { id: 'agenda' as ViewType, label: 'Agenda', icon: List },
    { id: 'month' as ViewType, label: 'Month', icon: Calendar },
    { id: 'week' as ViewType, label: 'Week', icon: Clock }
  ];

  return (
    <div className="flex bg-muted rounded-lg p-1 gap-1">
      {views.map((view) => {
        const Icon = view.icon;
        const isActive = currentView === view.id;
        
        return (
          <Button
            key={view.id}
            variant="ghost"
            size="sm"
            onClick={() => onViewChange(view.id)}
            className={cn(
              "flex-1 transition-all duration-200",
              isActive 
                ? "bg-background shadow-sm text-foreground" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 mr-2" />
            {view.label}
          </Button>
        );
      })}
    </div>
  );
}