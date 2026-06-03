import { Calendar, User, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PublicNavigation } from '@/components/PublicNavigation';
import { PublicFooter } from '@/components/PublicFooter';

const Blog = () => {
  const [selectedPost, setSelectedPost] = useState<any>(null);

  const blogPosts = [
    {
      id: 1,
      title: "Our Biggest Why",
      excerpt: "In a world where we're more digitally connected than ever, loneliness is quietly becoming one of the biggest challenges of our time.",
      author: "Emily Rance",
      date: "Dec 20, 2024",
      category: "Founder's Story",
      readTime: "8 min read",
      image: "/lovable-uploads/a4797709-717d-4d27-855f-b5c0a397dbac.png",
      fullContent: `In a world where we're more digitally connected than ever, loneliness is quietly becoming one of the biggest challenges of our time. The Harvard Study of Adult Development (the longest-running study on happiness) found that strong human connection is the key to a fulfilling life. Not success. Not status. Just people.

And yet nearly 1 in 2 adults report feeling lonely. In Australia alone more than 40% say they feel isolated — with young people feeling it the most. 

We're constantly online, but not always seen. We scroll, we tap, we double-tap — but are we really connecting?

Social media can be tricky. Growth and visibility often depend on who you know and who follows whom. If you're not already part of the clique events and gatherings can easily pass you by. Sadly, this often means the people who might need these events most end up missing out.

Its no secret our best conversations come from sharing memories, stories, and moments we've lived together — not just swapping the latest TikTok or viral post. It's those real-life experiences that stick with us, not the highlights we see online.

Mental health struggles don't just affect individuals — they ripple through whole communities. Research shows that strong community engagement can reduce suicide rates by up to 50%. Our personal experience of loosing two very important people during high school, is our biggest why. It was heartbreaking. These were the people who made everyone feel welcome, always the life of the party. Their passing shook us — but it also brought out something raw and beautiful. We showed up for each other in a way we hadn't before. No distractions, no small talk — just real presence. We laughed, we cried, we stayed close. 

The vision for Shomi runs deep, becoming a platform that helps people feel, experience and build a life of unforgettable moments. 

A place where doom scrolling ends with an RSVP, not another night spent watching from the sidelines. A vision to move from screen-time to real-time.

We want your local pub to have the same platform as a global tour. We want to break down barriers and build up community.

It is about so much more than events. It's about giving people a reason to get out, to reach out, and to be part of something.

Shomi isn't about being popular. It's about being present and we hope it becomes a little light in a very noisy world.

We're still building, but the heart is already here.

— Emily Rance
Founder, Shomi`
    },
    {
      id: 2,
      title: "Why We Make Real Friends at Events (and how to make it happen)",
      excerpt: "The surprisingly simple science behind those random connections that turn into lasting friendships",
      author: "Emily Rance",
      date: "March 1, 2025",
      category: "Community",
      readTime: "12 min read",
      image: "/lovable-uploads/5a463b33-8469-460d-8108-34ac7ce9287f.png",
      fullContent: `Why We Make Real Friends at Events (and how to make it happen)

**The surprisingly simple science behind those random connections that turn into lasting friendships**

There's that moment at a gig when the person next to you knows every single word to the same deep cut that seemed too obscure for anyone else to care about. Or when a team scores and complete strangers end up hugging like they're lifelong friends. These aren't just random moments—there's actually something pretty fascinating going on.

Think about it: some of the strongest friendships start in the weirdest places. The bond formed while squashed together trying to get closer to the stage at a tiny venue. The group that somehow comes together after getting soaked at an outdoor festival. The connection that sparks during a rain delay and turns into a regular matchday crew.

It raises an interesting question: why do some random encounters at events turn into real friendships while others just become "that was fun" memories?

**The Weird Science of Instant Connection**

Turns out, there's actual research on this stuff. When people experience something intense together—whether that's jumping around to live music, groaning when their team misses a penalty, or all singing along to the same chorus—their brains basically sync up.

Scientists call it "emotional synchrony," which sounds fancy but really just means everyone's feeling the same thing at the same time, and that creates a weird kind of instant bond. It's why people can feel immediately comfortable with someone they just met when they're both losing their minds to the same song.

There's also this thing about positive emotions making us more open to other people. So when something great happens—an amazing solo, an unexpected goal, a favorite song being played—people are literally more likely to turn to those around them and actually connect.

It's not complicated psychology, but it explains why deep conversations happen with strangers at 2am at festivals, or why the people shared celebrations feel like old friends immediately.

**When It Works vs When It Doesn't**

Everyone's been to events where nothing really clicked. Surrounded by people, maybe even talked to a few, but nothing stuck. Then there are those times where people just naturally end up hanging out with folks they've never met before.

The difference usually comes down to those unplanned moments. Not the main event itself, but the stuff around it. Waiting in line for drinks and bonding over how expensive they are. Helping someone who's dropped their phone in the crowd. Getting caught in the same downpour and all taking shelter together. Collectively groaning at a terrible support act.

These little shared experiences—especially the slightly annoying or unexpected ones—seem to work better for connection than just standing in the same place listening to the same music.

**Where It's Most Likely to Happen**

Some types of events are just better for meeting people than others:

**Multi-day festivals** are friendship goldmines because everyone's basically surviving together. People deal with questionable toilets, share charging cables, compare sunburn, and discover new bands together. Plus, the same faces keep appearing, which helps.

**Smaller gigs** in intimate venues work well because everyone feels part of something special. It's easier to chat between songs when there are 150 people instead of 15,000.

**Local sports** where the same faces show up regularly. Season ticket holders often become genuine friend groups because they're sharing all the highs and lows together over months or years.

**Genre-specific events** attract people with similar tastes. If someone seeks out underground electronic music or goes to death metal shows, they probably have other things in common too.

**Simple Things That Actually Work**

For those wanting to meet people at events (without being weird about it), there are some pretty straightforward approaches:

**Show up a bit early, hang around afterward.** The best conversations often happen when things are less chaotic. Plus, that's where the people who are really into it hang out, not just the casual attendees.

**Actually react to what's happening.** Dance, cheer, sing along—whatever feels natural. People notice genuine enthusiasm and it's infectious.

**Be helpful when possible.** Offer to take a group photo, share a phone light, point someone toward the toilets. Small acts of helpfulness often start conversations.

**Don't live through the phone.** Hard to connect with people when constantly filming. The memories made with people usually matter more than the footage anyway.

**Hang out in the quieter spaces.** Food areas, smoking sections, merchandise lines—anywhere people are taking a break from the main action and might actually want to chat.

**Why Music and Sports Work So Well**

There's something about sharing the same musical taste or supporting the same team that goes deeper than just "we like the same thing." It often reflects similar values, life experiences, or ways of seeing the world.

When someone gets excited about the same obscure track or has the same irrational hatred for a rival team, there's a recognition of something familiar. It's not just about the music or sport—it's about finding someone who gets a particular part of life.

Plus, these interests provide built-in future plans. "They're playing again next month," "Should we get tickets for the next match," "There's a festival you'd love." The connection has somewhere to go beyond just that one night.

**Making It Last Beyond the Event**

The real test is what happens afterward. Some connections naturally fade, which is fine—not every fun interaction needs to become a lasting friendship. But the ones that do stick usually have a few things in common:

People actually follow through on plans they made. If someone said they'd share that band recommendation or give a heads up about another gig, they do it. It doesn't have to be immediate, but following through shows it was genuine.

They create new shared experiences together. More shows, catching games, exploring new venues. The initial connection becomes the foundation for more memories.

They acknowledge the randomness of how they met. "Remember when we first met because we were both complaining about that terrible opening band?" These origin stories become part of the friendship.

**Just Be Open to It**

Here's the thing—these connections can't be forced, and that's kind of the point. The best event friendships happen when people are just being themselves, caught up in the moment, not thinking too hard about networking or meeting people.

Next time at a concert, festival, or game, it's worth paying attention to those in-between moments. The conversations during breaks, the shared reactions to what's happening, the little moments of human connection that happen when everyone's guards are down.

That person someone ends up talking to while waiting for the headliner? The one who helps find mates when separated in the crowd? They might just become a regular gig buddy, or the friend who introduces new favorite bands, or someone who's there for way more than just the music.

Sometimes the best part of a great night out isn't actually the show or the game—it's the people encountered along the way.`
    }
  ];

  const categories = ["All", "Founder's Story", "Community", "Psychology", "Inclusion", "Technology", "Networking", "Research"];

  return (
    <div className="min-h-screen bg-background">
      <PublicNavigation />

      {/* Hero Section */}
      <section className="pt-24 pb-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6">
            Our Stories
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Insights, stories, and research about building communities through events
          </p>
        </div>
      </section>

      {/* Category Filter */}
      <section className="pb-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((category) => (
              <Badge 
                key={category} 
                variant={category === "All" ? "default" : "outline"}
                className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                {category}
              </Badge>
            ))}
          </div>
        </div>
      </section>

      {/* Blog Posts Grid */}
      <section className="py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {blogPosts.map((post) => (
              <Card key={post.id} className="border-2 hover:border-primary/20 transition-colors cursor-pointer group" onClick={() => setSelectedPost(post)}>
                <div className="aspect-video bg-muted rounded-t-lg overflow-hidden">
                  <img 
                    src={post.image} 
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline">{post.category}</Badge>
                    <span className="text-sm text-muted-foreground">{post.readTime}</span>
                  </div>
                  <CardTitle className="text-xl group-hover:text-primary transition-colors">
                    {post.title}
                  </CardTitle>
                  <CardDescription className="text-base">
                    {post.excerpt}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <User className="h-4 w-4" />
                        <span>{post.author}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-4 w-4" />
                        <span>{post.date}</span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-primary group-hover:translate-x-1 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="py-20 px-4 bg-card">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Stay Updated</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Get the latest insights and stories delivered to your inbox
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-md mx-auto">
            <input 
              type="email" 
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <Button className="bg-gradient-primary">
              Subscribe
            </Button>
          </div>
        </div>
      </section>

      <PublicFooter />

      {/* Blog Post Modal */}
      <Dialog open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold mb-4">{selectedPost?.title}</DialogTitle>
          </DialogHeader>
          
          {selectedPost && (
            <div className="space-y-6">
              <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                <img 
                  src={selectedPost.image} 
                  alt={selectedPost.title}
                  className="w-full h-full object-cover"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <User className="h-4 w-4" />
                    <span>{selectedPost.author}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{selectedPost.date}</span>
                  </div>
                  <Badge variant="outline">{selectedPost.category}</Badge>
                  <span>{selectedPost.readTime}</span>
                </div>
              </div>
              
              <div className="prose prose-lg max-w-none">
                <div 
                  className="text-foreground leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: selectedPost.fullContent
                      .split('\n')
                      .map(line => {
                        // Convert **text** to <strong>text</strong>
                        const boldConverted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                        return boldConverted;
                      })
                      .join('<br>')
                  }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Blog;