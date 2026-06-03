import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import { useReviews } from "@/hooks/useReviews";
import { formatDistanceToNow } from "date-fns";

interface ReviewsListProps {
  entityType: string;
  entityId: string;
  showHeader?: boolean;
}

export function ReviewsList({ entityType, entityId, showHeader = true }: ReviewsListProps) {
  const { reviews, loading, averageRating } = useReviews(entityType, entityId);

  if (loading) {
    return <div>Loading reviews...</div>;
  }

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {showHeader && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Reviews
              {reviews.length > 0 && (
                <Badge variant="secondary">
                  {averageRating} ({reviews.length})
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      )}

      {reviews.length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">
              No reviews yet. Be the first to leave a review!
            </p>
          </CardContent>
        </Card>
      ) : (
        reviews.map((review) => (
          <Card key={review.id}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <Avatar>
                  <AvatarImage src="" />
                  <AvatarFallback>U</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {renderStars(review.rating)}
                      <span className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  
                  {review.title && (
                    <h4 className="font-semibold">{review.title}</h4>
                  )}
                  
                  {review.comment && (
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {review.comment}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}