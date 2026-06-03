import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Check, Crown, Sparkles, Users, Bell, Shield, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Subscription() {
  const { toast } = useToast();
  const [currentPlan, setCurrentPlan] = useState("free");
  const [email, setEmail] = useState("");
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);

  useEffect(() => {
    document.title = "Account & Subscription | Shomi";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Manage your Shomi account and choose your subscription plan.");
  }, []);

  const handleJoinWaitlist = () => {
    if (!email || !email.includes('@')) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    // Simulate adding to waitlist
    toast({
      title: "Added to Waitlist!",
      description: "We'll notify you when Premium features are available.",
    });
    setEmail("");
    setIsWaitlistOpen(false);
  };

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      period: "forever",
      description: "Perfect for getting started with event discovery",
      features: [
        "Browse all events",
        "Basic recommendations",
        "Follow friends",
        "Join public events",
        "Basic profile features"
      ],
      badge: null,
      buttonText: "Current Plan",
      buttonVariant: "outline" as const,
      disabled: true,
      popular: false
    },
    {
      id: "premium",
      name: "Premium",
      price: "$14.99",
      period: "per month",
      description: "Advanced features for event enthusiasts",
      features: [
        "Everything in Free",
        "Advanced event recommendations",
        "Create private events",
        "Priority event notifications",
        "Premium profile customization",
        "Analytics dashboard",
        "Early access to new features",
        "Ad-free experience"
      ],
      badge: "Coming Soon",
      buttonText: "Join Waitlist",
      buttonVariant: "default" as const,
      disabled: false,
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link 
            to="/profile" 
            className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-3xl font-bold">Account & Subscription</h1>
          <p className="text-muted-foreground">Manage your subscription plan and billing preferences</p>
        </div>

        {/* Current Plan Status */}
        <Card className="mb-8 border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Current Plan: Free</h3>
                  <p className="text-sm text-muted-foreground">
                    You're currently on the free plan with basic features
                  </p>
                </div>
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Active
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Pricing Plans */}
        <div className="grid md:grid-cols-2 gap-8">
          {plans.map((plan) => (
            <Card 
              key={plan.id} 
              className={`relative ${
                plan.popular 
                  ? 'border-primary shadow-lg scale-105' 
                  : 'border-border'
              } ${currentPlan === plan.id ? 'ring-2 ring-primary' : ''}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-8 pt-8">
                <div className="flex items-center justify-center gap-2 mb-2">
                  {plan.id === "premium" && <Crown className="h-5 w-5 text-yellow-500" />}
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  {plan.badge && (
                    <Badge variant="secondary" className="ml-2">
                      {plan.badge}
                    </Badge>
                  )}
                </div>
                <div className="mb-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground text-lg">/{plan.period}</span>
                </div>
                <CardDescription className="text-base">
                  {plan.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4">
                  {plan.id === "free" ? (
                    <Button 
                      variant={plan.buttonVariant} 
                      className="w-full" 
                      disabled={plan.disabled}
                    >
                      <Check className="mr-2 h-4 w-4" />
                      {plan.buttonText}
                    </Button>
                  ) : (
                    <Dialog open={isWaitlistOpen} onOpenChange={setIsWaitlistOpen}>
                      <DialogTrigger asChild>
                        <Button 
                          variant={plan.buttonVariant} 
                          className="w-full"
                        >
                          <Bell className="mr-2 h-4 w-4" />
                          {plan.buttonText}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-purple-500" />
                            Join Premium Waitlist
                          </DialogTitle>
                          <DialogDescription>
                            Be the first to know when Premium features launch! We'll send you an early access invite.
                          </DialogDescription>
                        </DialogHeader>
                        
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <Input
                              id="email"
                              type="email"
                              placeholder="your.email@example.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                            />
                          </div>
                          
                          <div className="bg-muted/50 p-4 rounded-lg">
                            <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                              <Crown className="h-4 w-4 text-yellow-500" />
                              What to expect:
                            </h4>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              <li>• Early access to Premium features</li>
                              <li>• Special launch pricing</li>
                              <li>• Exclusive beta testing opportunities</li>
                              <li>• Priority customer support</li>
                            </ul>
                          </div>
                        </div>

                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsWaitlistOpen(false)}>
                            Cancel
                          </Button>
                          <Button onClick={handleJoinWaitlist}>
                            Join Waitlist
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Additional Info */}
        <div className="mt-16">
          <Card className="max-w-2xl">
            <CardContent className="pt-6">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Shield className="h-5 w-5 text-green-500" />
                <h3 className="font-semibold">Secure & Flexible</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                All plans include secure payments, data protection, and the ability to cancel anytime. 
                No hidden fees or long-term commitments.
              </p>
              <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  <span>Instant activation</span>
                </div>
                <div className="flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  <span>Secure payments</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  <span>24/7 support</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
