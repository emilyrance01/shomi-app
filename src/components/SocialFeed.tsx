import { useState } from 'react';
import { Heart, MessageCircle, Share2, Clock, Users, Star, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useSocialFeed, SocialFeedItem } from '@/hooks/useSocialFeed';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

export function SocialFeed() {
  const { feedItems, loading, likeFeedItem } = useSocialFeed();

  const getActivityIcon = (type: SocialFeedItem['type']) => {
    switch (type) {
      case 'event_join':
        return <Calendar className="h-4 w-4 text-primary" />;
      case 'event_create':
        return <Star className="h-4 w-4 text-orange-500" />;
      case 'friend_follow':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'event_review':
        return <MessageCircle className="h-4 w-4 text-green-500" />;
      default:
        return <Star className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type: SocialFeedItem['type']) => {
    switch (type) {
      case 'event_join':
        return 'bg-primary/10';
      case 'event_create':
        return 'bg-orange-500/10';
      case 'friend_follow':
        return 'bg-blue-500/10';
      case 'event_review':
        return 'bg-green-500/10';
      default:
        return 'bg-muted';
    }
  };

  const formatActivityText = (item: SocialFeedItem) => {
    switch (item.type) {
      case 'event_join':
        return (
          <span>
            <span className="font-medium">{item.user_name}</span> {item.content}{' '}
            {item.event_title && (
              <Link 
                to={`/events/${item.event_id}`} 
                className="font-medium text-primary hover:underline"
              >
                {item.event_title}
              </Link>
            )}
          </span>
        );
      case 'friend_follow':
        return (
          <span>
            <span className="font-medium">{item.user_name}</span> {item.content}{' '}
            <span className="font-medium">{item.target_user_name}</span>
          </span>
        );
      case 'event_review':
        return (
          <span>
            <span className="font-medium">{item.user_name}</span> {item.content}
          </span>
        );
      default:
        return (
          <span>
            <span className="font-medium">{item.user_name}</span> {item.content}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 bg-muted rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (feedItems.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Your feed is empty</h3>
        <p className="text-muted-foreground mb-4">
          Follow friends to see their activity and discover new events together
        </p>
        <Button asChild>
          <Link to="/messages">Find Friends</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedItems.map((item) => (
        <Card key={item.id} className="overflow-hidden">
          <CardContent className="p-4">
            {/* Header with user info and activity */}
            <div className="flex items-start gap-3 mb-3">
              <Link to={`/profile/${item.user_id}`} className="relative">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={item.user_avatar} />
                  <AvatarFallback>
                    {item.user_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {/* Activity indicator */}
                <div className={`absolute -bottom-1 -right-1 p-1 rounded-full ${getActivityColor(item.type)}`}>
                  {getActivityIcon(item.type)}
                </div>
              </Link>
              
              <div className="flex-1 min-w-0">
                <div className="text-sm">
                  {formatActivityText(item)}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                </div>
              </div>
            </div>

            {/* Event preview if applicable */}
            {item.event_image && item.event_title && (
              <Link to={`/events/${item.event_id}`} className="block mb-3">
                <div className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  <img 
                    src={item.event_image} 
                    alt={item.event_title}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-3">
                    <h4 className="font-medium line-clamp-1">{item.event_title}</h4>
                  </div>
                </div>
              </Link>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => likeFeedItem(item.id)}
                  className={`gap-1 ${item.is_liked ? 'text-red-500' : 'text-muted-foreground'}`}
                >
                  <Heart className={`h-4 w-4 ${item.is_liked ? 'fill-current' : ''}`} />
                  {item.likes_count > 0 && item.likes_count}
                </Button>
                
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
                  <MessageCircle className="h-4 w-4" />
                  {item.comments_count > 0 && item.comments_count}
                </Button>
                
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}