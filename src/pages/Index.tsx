import { MapPin, Calendar, Users, ArrowRight, Globe, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { sampleEvents } from '@/data/sampleEvents';
import { PublicNavigation } from '@/components/PublicNavigation';
import { PublicFooter } from '@/components/PublicFooter';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <PublicHome />
    </div>
  );
};


// Component for public marketing view
const PublicHome = () => {
  const topEvents = sampleEvents.slice(0, 6);

  const blogPosts = [
    {
      id: 1,
      title: "Our Biggest Why",
      excerpt: "In a world where we're more digitally connected than ever, loneliness is quietly becoming one of the biggest challenges of our time.",
      author: "Emily Rance",
      date: "Dec 20, 2024",
      category: "Founder's Story",
      image: "/lovable-uploads/a4797709-717d-4d27-855f-b5c0a397dbac.png"
    },
    {
      id: 2,
      title: "Building Meaningful Connections Through Events",
      excerpt: "Discover how shared experiences at events create lasting friendships and professional networks.",
      author: "Sarah Johnson",
      date: "Dec 15, 2024",
      category: "Community",
      image: "/lovable-uploads/5a463b33-8469-460d-8108-34ac7ce9287f.png"
    }
  ];

  return (
    <>
      {/* Shared Public Navigation */}
      <PublicNavigation transparent />

      {/* Hero Section */}
      <div className="relative h-screen overflow-hidden">
        <img 
          src="/lovable-uploads/f9795e08-4e08-4310-b266-142c58523eab.png"
          alt="People celebrating at festival" 
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="text-left space-y-4 px-8 max-w-2xl">
            <h1 className="text-5xl md:text-6xl font-bold text-white drop-shadow-2xl">
              never miss a moment
            </h1>
            <p className="text-lg md:text-xl text-white drop-shadow-xl font-light tracking-wide">
              discover • connect • experience
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button size="lg" className="bg-gradient-primary shadow-glow hover:shadow-hover transition-all duration-300 hover:scale-105" asChild>
                <Link to="/auth?mode=signup">
                  Sign Up Free
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-white/10 text-white border-white/30 hover:bg-white/20" asChild>
                <Link to="/how-it-works">
                  Learn More
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Events Preview Section */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">Upcoming Events</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Get a sneak peek at some of the amazing events happening in your area
            </p>
          </div>
          
          <Carousel className="w-full max-w-5xl mx-auto">
            <CarouselContent>
              {topEvents.map((event) => (
                <CarouselItem key={event.id} className="md:basis-1/3">
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow group h-full">
                    <div className="aspect-video bg-muted">
                      <img 
                        src={event.image} 
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <CardHeader>
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline">{event.category}</Badge>
                        <div className="flex items-center text-muted-foreground">
                          <Users className="h-4 w-4 mr-1" />
                          <span className="text-sm">23 going</span>
                        </div>
                      </div>
                      <CardTitle className="text-xl group-hover:text-primary transition-colors">
                        {event.title}
                      </CardTitle>
                      <CardDescription className="text-base">
                        {event.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex items-center text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-2" />
                          <span className="text-sm">{event.date}</span>
                        </div>
                        <div className="flex items-center text-muted-foreground">
                          <MapPin className="h-4 w-4 mr-2" />
                          <span className="text-sm">{event.location}</span>
                        </div>
                      </div>
                      <Button className="w-full mt-4" asChild>
                        <Link to={`/events/${event.id}`}>View Details</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>

          <div className="text-center mt-12">
            <Button size="lg" variant="outline" asChild>
              <Link to="/auth?mode=signup">
                View All Events
                <ArrowRight className="h-5 w-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Blog Posts Preview Section */}
      <section className="py-20 px-4 bg-card">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">Our Stories</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Read about our journey, insights, and the stories that inspire us to build connections
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {blogPosts.map((post) => (
              <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                <div className="aspect-video bg-muted">
                  <img 
                    src={post.image} 
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline">{post.category}</Badge>
                    <span className="text-sm text-muted-foreground">{post.date}</span>
                  </div>
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">
                    {post.title}
                  </CardTitle>
                  <CardDescription className="text-base">
                    {post.excerpt}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="ghost" className="p-0 h-auto" asChild>
                    <Link to="/blog" className="text-primary flex items-center">
                      Read More
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button size="lg" variant="outline" asChild>
              <Link to="/blog">
                Read All Stories
                <ArrowRight className="h-5 w-5 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">Why Shomi?</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              We're building connections that matter, one event at a time
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Globe className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Discover</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Find events that match your interests from local meetups to major festivals
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Connect</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Meet like-minded people and build lasting friendships through shared experiences
                </CardDescription>
              </CardContent>
            </Card>
            
            <Card className="text-center p-6 border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-white" />
                </div>
                <CardTitle>Experience</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Create unforgettable memories and live life to the fullest with every event
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-br from-primary/10 to-primary/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-foreground mb-6">Ready to Start Your Journey?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join thousands of people already discovering amazing events and building meaningful connections
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button size="lg" className="bg-gradient-primary shadow-glow hover:shadow-hover transition-all duration-300 hover:scale-105" asChild>
              <Link to="/auth?mode=signup">
                Sign Up Free
                <ArrowRight className="h-5 w-5 ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/how-it-works">
                Learn How It Works
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Shared Public Footer */}
      <PublicFooter />
    </>
  );
};

export default Index;
