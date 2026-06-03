import { useState, useEffect } from 'react';
import { BarChart3, Calendar, MessageSquare, UserCog, TrendingUp, LogOut, MoreHorizontal, MapPin, Settings, X, User, ArrowRightLeft } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface HostBottomNavigationProps {
  showBottomNav: boolean;
}

export const HostBottomNavigation = ({ showBottomNav }: HostBottomNavigationProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { switchRole } = useUnifiedAuth();
  const currentPath = location.pathname;
  const [moreOpen, setMoreOpen] = useState(false);
  
  const navItems = [
    { name: 'Dashboard', path: '/host/dashboard', icon: BarChart3 },
    { name: 'Calendar', path: '/host/dashboard/events', icon: Calendar },
    { name: 'Messages', path: '/host/dashboard/messages', icon: MessageSquare },
    { name: 'Analytics', path: '/host/dashboard/analytics', icon: TrendingUp },
  ];

  const handleSignOut = async () => {
    setMoreOpen(false);
    await signOut();
    navigate('/');
  };
  
  const getNavItemClass = (path: string) => {
    const isActive = currentPath === path || (path === '/host/dashboard' && currentPath === '/host/dashboard');
    return `flex flex-col items-center space-y-1 p-2 rounded-lg transition-colors min-w-0 ${
      isActive 
        ? 'bg-primary/20 text-primary' 
        : 'hover:bg-primary/10 text-muted-foreground hover:text-primary'
    }`;
  };

  return (
    <div className={`fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-sm border-t border-border shadow-lg transition-transform duration-300 md:hidden ${
      showBottomNav ? 'translate-y-0' : 'translate-y-full'
    }`}>
      <div className="flex items-center justify-around py-2 px-2 max-w-full mx-auto">
        {navItems.map((item) => (
          <Link 
            key={item.name}
            to={item.path} 
            className={getNavItemClass(item.path)}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            <span className="text-xs font-medium truncate">{item.name}</span>
          </Link>
        ))}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-colors min-w-0 ${
              moreOpen ? 'bg-primary/20 text-primary' : 'hover:bg-primary/10 text-muted-foreground hover:text-primary'
            }`}>
              <MoreHorizontal className="h-5 w-5 flex-shrink-0" />
              <span className="text-xs font-medium truncate">More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl">
            <SheetHeader>
              <SheetTitle>More Options</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-2 py-4">
              <Button
                variant="ghost"
                className="justify-start gap-3 h-12 text-base"
                onClick={() => { setMoreOpen(false); navigate('/host/dashboard/profile'); }}
              >
                <UserCog className="h-5 w-5" />
                Profile
              </Button>
              <Button
                variant="ghost"
                className="justify-start gap-3 h-12 text-base"
                onClick={() => { setMoreOpen(false); navigate('/'); }}
              >
                <MapPin className="h-5 w-5" />
                Browse Events
              </Button>
              <Separator />
              <Button
                variant="ghost"
                className="justify-start gap-3 h-12 text-base"
                onClick={() => { setMoreOpen(false); switchRole('user'); navigate('/dashboard'); }}
              >
                <User className="h-5 w-5" />
                Switch to Personal
                <ArrowRightLeft className="ml-auto h-3 w-3 text-muted-foreground" />
              </Button>
              <Separator />
              <Button
                variant="ghost"
                className="justify-start gap-3 h-12 text-base text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={handleSignOut}
              >
                <LogOut className="h-5 w-5" />
                Sign Out
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      {/* Add safe area padding for devices with home indicators */}
      <div className="h-safe-bottom bg-card/95"></div>
    </div>
  );
};

export const useHostNavigation = () => {
  const [showBottomNav, setShowBottomNav] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Always show bottom nav on mobile for better UX
      if (window.innerWidth < 768) {
        setShowBottomNav(true);
      } else {
        // Hide on desktop since we have sidebar
        setShowBottomNav(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    const handleResize = () => {
      // Show/hide based on screen size
      if (window.innerWidth < 768) {
        setShowBottomNav(true);
      } else {
        setShowBottomNav(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    
    // Initial check
    handleResize();
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [lastScrollY]);

  return { showBottomNav };
};