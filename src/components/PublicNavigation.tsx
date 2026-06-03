import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';

interface PublicNavigationProps {
  transparent?: boolean;
}

export const PublicNavigation = ({ transparent = false }: PublicNavigationProps) => {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!transparent) return;
    
    const handleScroll = () => {
      setHeaderScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [transparent]);

  const isScrolledOrSolid = !transparent || headerScrolled;

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
      isScrolledOrSolid
        ? 'bg-background/95 backdrop-blur-sm border-b border-border shadow-sm' 
        : 'bg-transparent'
    }`}>
      <div className="px-4 md:px-6 lg:px-8 py-3 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/" className="flex items-center">
          <img 
            src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" 
            alt="Shomi" 
            className={`h-8 transition-all duration-300 ${
              isScrolledOrSolid ? '' : 'brightness-0 invert'
            }`}
          />
        </Link>
        
        {isMobile ? (
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={`${isScrolledOrSolid ? 'text-foreground' : 'text-white'} hover:bg-white/10`}
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-background border-l border-border">
              <SheetHeader>
                <SheetTitle className="text-left">Menu</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col space-y-2 mt-6">
                <Button 
                  variant="ghost" 
                  className="justify-start h-12 text-base font-normal"
                  asChild
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Link to="/how-it-works">How It Works</Link>
                </Button>
                <Button 
                  variant="ghost" 
                  className="justify-start h-12 text-base font-normal"
                  asChild
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Link to="/blog">Our Stories</Link>
                </Button>
                <div className="border-t border-border pt-4 mt-4 space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full h-12 text-base"
                    asChild
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/auth">Log In</Link>
                  </Button>
                  <Button 
                    className="w-full h-12 text-base bg-gradient-primary"
                    asChild
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/auth?mode=signup">Sign Up</Link>
                  </Button>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        ) : (
          <nav className="flex items-center space-x-1">
            <Button 
              variant="ghost" 
              size="sm" 
              className={`font-medium ${isScrolledOrSolid ? 'text-foreground hover:bg-accent' : 'text-white hover:bg-white/10'}`}
              asChild
            >
              <Link to="/how-it-works">How It Works</Link>
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className={`font-medium ${isScrolledOrSolid ? 'text-foreground hover:bg-accent' : 'text-white hover:bg-white/10'}`}
              asChild
            >
              <Link to="/blog">Our Stories</Link>
            </Button>
            <div className="w-px h-6 bg-border/50 mx-2" />
            <Button variant="ghost" size="sm" className={isScrolledOrSolid ? '' : 'text-white hover:bg-white/10'} asChild>
              <Link to="/auth">Log In</Link>
            </Button>
            <Button size="sm" className="bg-gradient-primary ml-1" asChild>
              <Link to="/auth?mode=signup">Sign Up</Link>
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
};
