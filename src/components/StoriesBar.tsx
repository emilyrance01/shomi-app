import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function StoriesBar() {
  // Temporarily hidden until real organiser data is available
  const hostCircles: { id: string; label: string; avatar?: string }[] = [];
  if (hostCircles.length === 0) return null;
  return (
    <div className="w-full overflow-x-auto scrollbar-none">
      <div className="flex gap-4 px-4 py-3">
        {hostCircles.map(c => (
          <div key={c.id} className="flex flex-col items-center gap-2">
            <div className="p-[2px] rounded-full bg-gradient-primary hover-scale">
              <div className="p-[2px] rounded-full bg-background">
                <Avatar className="h-14 w-14 border-2 border-primary/30">
                  <AvatarImage src={c.avatar} alt={`${c.label} avatar`} />
                  <AvatarFallback className="bg-muted text-foreground">
                    {c.label.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>
            <span className="text-xs max-w-16 truncate text-foreground/80">{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
