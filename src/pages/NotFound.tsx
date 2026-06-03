import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center">
      <div className="text-center space-y-6">
        <div>
          <img src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" alt="Shomi" className="h-8 mb-2" />
        </div>
        
        <div>
          <h2 className="text-4xl font-bold mb-4">404</h2>
          <p className="text-xl text-muted-foreground mb-4">Oops! Page not found</p>
          <Button asChild>
            <Link to="/dashboard">
              Return to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
