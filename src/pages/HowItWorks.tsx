import { useState, useEffect, useRef } from 'react';
import { ArrowRight, CheckCircle, Users, Calendar, MapPin, MessageSquare, Zap, Building2, BarChart3, CreditCard, Map, BookmarkPlus, Share2, CalendarCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PublicNavigation } from '@/components/PublicNavigation';
import { PublicFooter } from '@/components/PublicFooter';

const HowItWorks = () => {
  const userSteps = [
    {
      step: "01",
      title: "Create Your Account",
      description: "Sign up for free and tell us about your interests. We'll customize your experience based on what you love.",
      icon: Users,
      features: ["Personalized event recommendations", "Interest-based matching", "Community preferences"]
    },
    {
      step: "02", 
      title: "Discover Events",
      description: "Browse curated events that match your interests, from local meetups to major festivals happening around you.",
      icon: Calendar,
      features: ["Smart event filtering", "Location-based discovery", "Category preferences"]
    },
    {
      step: "03",
      title: "Connect & Plan",
      description: "See who's going, connect with like-minded people, and plan your experience together before the event.",
      icon: MessageSquare,
      features: ["Event chat rooms", "Attendee profiles", "Group planning tools"]
    },
    {
      step: "04",
      title: "Attend & Experience", 
      description: "Show up, meet your connections, and create unforgettable memories with your new community.",
      icon: Zap,
      features: ["Real-time event updates", "In-person meetups", "Memory sharing"]
    }
  ];

  const businessSteps = [
    {
      step: "01",
      title: "Apply to Host",
      description: "Submit your business application and get verified to start hosting events on our platform.",
      icon: Building2,
      features: ["Quick verification process", "Business profile setup", "Venue registration"]
    },
    {
      step: "02", 
      title: "Create Events",
      description: "Use our intuitive tools to create compelling events that attract your ideal audience.",
      icon: Calendar,
      features: ["Event creation wizard", "Rich media uploads", "Audience targeting"]
    },
    {
      step: "03",
      title: "Manage & Promote",
      description: "Track registrations, communicate with attendees, and promote your events to reach more people.",
      icon: BarChart3,
      features: ["Real-time analytics", "Attendee messaging", "Promotional tools"]
    },
    {
      step: "04",
      title: "Host & Grow", 
      description: "Deliver amazing experiences and build a loyal community around your brand and events.",
      icon: CreditCard,
      features: ["Payment processing", "Feedback collection", "Community building"]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <PublicNavigation />

      {/* Hero Section */}
      <section className="relative pt-24 pb-16 px-4 min-h-[70vh] flex items-center">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: 'url(/lovable-uploads/d65128dd-aab0-43eb-8cf9-aae1638cb89f.png)' }}
        />
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/50" />
        
        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            How Shomi Works
          </h1>
          <p className="text-xl text-white/90 max-w-2xl mx-auto mb-8">
            From discovery to unforgettable experiences - here's how we bring people together through events
          </p>
        </div>
      </section>

      {/* Tab Selection */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Tabs defaultValue="users" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-12">
              <TabsTrigger value="users" className="text-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">For Users</TabsTrigger>
              <TabsTrigger value="businesses" className="text-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">For Businesses</TabsTrigger>
            </TabsList>
            
            <TabsContent value="users">
              <TimelineSection steps={userSteps} />
            </TabsContent>
            
            <TabsContent value="businesses">
              <TimelineSection steps={businessSteps} />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Key Features Section */}
      <section className="py-20 px-4 bg-card">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">Key Features</h2>
            <p className="text-xl text-muted-foreground">
              Everything you need to discover, plan, and enjoy amazing events
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Map className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Smart Map Search</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Discover events near you with intelligent location-based search and interactive maps
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <CalendarCheck className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Calendar Support</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Sync events to your calendar and never miss out on experiences that matter to you
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <CardTitle>In App Planning</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Coordinate with friends, create group plans, and organize your event experience seamlessly
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Messaging</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Connect with attendees, join event discussions, and build relationships before you arrive
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookmarkPlus className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Save & Share</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Bookmark favorite events and share discoveries with friends across social platforms
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Smart Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Get personalized event suggestions based on your interests and past activity
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">Why Choose Shomi?</h2>
            <p className="text-xl text-muted-foreground">
              We're more than just an event platform - we're building communities
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Quality Connections</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Meet genuine people who share your passions and interests, not just random attendees
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <MapPin className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Local & Global</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Discover events in your neighborhood and connect with communities worldwide
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Seamless Experience</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  From discovery to attendance, everything flows naturally without friction
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-foreground mb-6">Ready to Start Your Journey?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join thousands of people who are already discovering amazing events and building meaningful connections
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" className="bg-gradient-primary shadow-glow hover:shadow-hover transition-all duration-300 hover:scale-105" asChild>
              <Link to="/auth">
                Get Started Free
                <ArrowRight className="h-5 w-5 ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/business/create">
                Apply as Business
                <Building2 className="h-5 w-5 ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/">
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

// Timeline Section Component with Scroll Animations
const TimelineSection = ({ steps }: { steps: any[] }) => {
  const [visibleItems, setVisibleItems] = useState<number[]>([]);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = parseInt(entry.target.getAttribute('data-index') || '0');
          if (entry.isIntersecting) {
            setVisibleItems(prev => [...prev.filter(i => i !== index), index]);
          }
        });
      },
      { threshold: 0.2, rootMargin: '50px' }
    );

    itemRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-16">
      <div className="max-w-6xl mx-auto">
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-primary transform md:-translate-x-1/2"></div>
          
          {steps.map((step, index) => (
            <div 
              key={index} 
              ref={el => itemRefs.current[index] = el}
              data-index={index}
              className={`relative flex items-center mb-4 ${index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}
            >
              {/* Timeline Dot */}
              <div className={`absolute left-8 md:left-1/2 w-4 h-4 bg-gradient-primary rounded-full transform md:-translate-x-1/2 z-10 transition-all duration-500 ${
                visibleItems.includes(index) ? 'scale-100 opacity-100' : 'scale-50 opacity-50'
              }`}></div>
              
              {/* Content Card */}
              <div className={`ml-16 md:ml-0 md:w-1/2 ${index % 2 === 0 ? 'md:pr-12' : 'md:pl-12'} transition-all duration-700 ease-out ${
                visibleItems.includes(index) 
                  ? 'opacity-100 translate-y-0 scale-100' 
                  : 'opacity-0 translate-y-8 scale-95'
              }`}>
                <Card className="border-2 hover:border-primary/20 transition-all duration-300 hover:shadow-lg hover:scale-105">
                  <CardHeader>
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center transition-transform duration-300 hover:scale-110">
                        <step.icon className="h-6 w-6 text-white" />
                      </div>
                      <div className="text-3xl font-bold text-primary">{step.step}</div>
                    </div>
                    <CardTitle className="text-2xl">{step.title}</CardTitle>
                    <CardDescription className="text-base">{step.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {step.features.map((feature: string, featureIndex: number) => (
                        <li key={featureIndex} className="flex items-center space-x-2 opacity-0 animate-fade-in" style={{ animationDelay: `${visibleItems.includes(index) ? featureIndex * 100 : 0}ms` }}>
                          <CheckCircle className="h-4 w-4 text-primary" />
                          <span className="text-sm text-muted-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;