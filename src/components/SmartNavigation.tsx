import { Search, Calendar, MessageSquare, User, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const navItems = [
  { path: '/dashboard', icon: Home, label: 'Home' },
  { path: '/search', icon: Search, label: 'Search' },
  { path: '/messages', icon: MessageSquare, label: 'Messages' },
  { path: '/calendar', icon: Calendar, label: 'Calendar' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export const SmartBottomNavigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  const { user } = useAuth();
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);

  useEffect(() => {
    if (!user) return;

    const checkUnread = async () => {
      const { count } = await supabase
        .from('direct_messages')
        .select('*', { count: 'exact', head: true })
        .eq('recipient_id', user.id)
        .eq('read', false);
      setHasUnreadMessages((count || 0) > 0);
    };

    checkUnread();

    const channel = supabase
      .channel('nav-unread-messages')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'direct_messages', filter: `recipient_id=eq.${user.id}` },
        () => checkUnread()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-t border-border"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-around py-2 px-2 w-full max-w-lg mx-auto">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = currentPath === path || (path === '/dashboard' && currentPath === '/');
          const showDot = path === '/messages' && hasUnreadMessages;
          
          return (
            <Link
              key={path}
              to={path}
              className={cn(
                "relative flex flex-col items-center justify-center min-w-[56px] py-2 px-3 rounded-xl transition-all duration-200",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={cn("h-6 w-6 transition-transform", isActive && "scale-110")} strokeWidth={isActive ? 2.5 : 2} />
              {showDot && (
                <span className="absolute top-1 right-2 h-2.5 w-2.5 rounded-full bg-green-500 border-2 border-background" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
