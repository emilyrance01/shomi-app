import { Link } from 'react-router-dom';

export const PublicFooter = () => {
  return (
    <footer className="py-12 px-4 bg-foreground text-background">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2">
            <img 
              src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" 
              alt="Shomi" 
              className="h-8 mb-4 brightness-0 invert"
            />
            <p className="text-background/70 max-w-sm">
              Helping people discover, connect, and experience life's best moments together.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Explore</h4>
            <nav className="space-y-2">
              <Link to="/how-it-works" className="block text-background/70 hover:text-background transition-colors">
                How It Works
              </Link>
              <Link to="/blog" className="block text-background/70 hover:text-background transition-colors">
                Our Stories
              </Link>
            </nav>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Get Started</h4>
            <nav className="space-y-2">
              <Link to="/auth?mode=signup" className="block text-background/70 hover:text-background transition-colors">
                Sign Up
              </Link>
              <Link to="/auth" className="block text-background/70 hover:text-background transition-colors">
                Log In
              </Link>
              <Link to="/business/create" className="block text-background/70 hover:text-background transition-colors">
                For Businesses
              </Link>
            </nav>
          </div>
        </div>
        <div className="border-t border-background/20 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-background/50 text-sm">
            © {new Date().getFullYear()} Shomi. All rights reserved.
          </p>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/terms" className="text-background/50 hover:text-background transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="text-background/50 hover:text-background transition-colors">
              Privacy Policy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};
