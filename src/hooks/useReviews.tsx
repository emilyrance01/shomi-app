import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Review {
  id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  rating: number;
  title?: string;
  comment?: string;
  helpful_count: number;
  created_at: string;
  updated_at: string;
}

interface CreateReviewData {
  entity_type: string;
  entity_id: string;
  rating: number;
  title?: string;
  comment?: string;
}

export const useReviews = (entityType?: string, entityId?: string) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [averageRating, setAverageRating] = useState(0);
  const { toast } = useToast();

  const fetchReviews = async () => {
    try {
      let query = supabase.from('reviews').select('*');
      
      if (entityType && entityId) {
        query = query.eq('entity_type', entityType).eq('entity_id', entityId);
      }
      
      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      setReviews(data || []);
      
      if (data && data.length > 0) {
        const avg = data.reduce((sum, review) => sum + review.rating, 0) / data.length;
        setAverageRating(Math.round(avg * 10) / 10);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch reviews",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createReview = async (reviewData: CreateReviewData) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        toast({
          title: "Error",
          description: "You must be logged in to write a review",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('reviews')
        .insert({
          ...reviewData,
          user_id: user.user.id
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Review submitted successfully!"
      });

      await fetchReviews();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit review",
        variant: "destructive"
      });
    }
  };

  const updateReview = async (reviewId: string, updates: Partial<CreateReviewData>) => {
    try {
      // Only allow updating content fields, not helpful_count
      const safeUpdates: Partial<CreateReviewData> = {};
      if (updates.rating !== undefined) safeUpdates.rating = updates.rating;
      if (updates.title !== undefined) safeUpdates.title = updates.title;
      if (updates.comment !== undefined) safeUpdates.comment = updates.comment;

      const { error } = await supabase
        .from('reviews')
        .update(safeUpdates)
        .eq('id', reviewId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Review updated successfully!"
      });

      await fetchReviews();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update review",
        variant: "destructive"
      });
    }
  };

  const deleteReview = async (reviewId: string) => {
    try {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Review deleted successfully!"
      });

      await fetchReviews();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete review",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [entityType, entityId]);

  return {
    reviews,
    loading,
    averageRating,
    createReview,
    updateReview,
    deleteReview,
    refetch: fetchReviews
  };
};