import { useState, useEffect } from 'react';

const SHOMI_SYSTEM_USER_ID = '00000000-0000-0000-0000-000000000001';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  read: boolean;
  created_at: string;
}

interface ConversationProfile {
  display_name: string;
  avatar_url: string | null;
}

interface Conversation {
  user_id: string;
  latest_message: DirectMessage;
  unread_count: number;
  profile?: ConversationProfile;
}

export const useDirectMessages = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchConversations = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      const { data, error } = await supabase
        .from('direct_messages')
        .select('*')
        .or(`sender_id.eq.${user.user.id},recipient_id.eq.${user.user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group messages by conversation partner
      const conversationMap = new Map<string, Conversation>();
      
      data?.forEach(message => {
        const partnerId = message.sender_id === user.user.id 
          ? message.recipient_id 
          : message.sender_id;
        
        if (!conversationMap.has(partnerId)) {
          conversationMap.set(partnerId, {
            user_id: partnerId,
            latest_message: message,
            unread_count: 0
          });
        }
        
        const conversation = conversationMap.get(partnerId)!;
        if (message.created_at > conversation.latest_message.created_at) {
          conversation.latest_message = message;
        }
        
        if (!message.read && message.recipient_id === user.user.id) {
          conversation.unread_count++;
        }
      });

      // Fetch profiles for all conversation partners
      const partnerIds = Array.from(conversationMap.keys());
      if (partnerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, display_name, avatar_url')
          .in('user_id', partnerIds);

        profiles?.forEach(profile => {
          const conv = conversationMap.get(profile.user_id);
          if (conv) {
            conv.profile = {
              display_name: profile.display_name || 'User',
              avatar_url: profile.avatar_url,
            };
          }
        });

        // Add fallback profile for Shomi system user
        const shomiConv = conversationMap.get(SHOMI_SYSTEM_USER_ID);
        if (shomiConv && !shomiConv.profile) {
          shomiConv.profile = {
            display_name: 'Shomi',
            avatar_url: null,
          };
        }
      }

      setConversations(Array.from(conversationMap.values()));
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch conversations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (userId: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      const { data, error } = await supabase
        .from('direct_messages')
        .select('*')
        .or(`and(sender_id.eq.${user.user.id},recipient_id.eq.${userId}),and(sender_id.eq.${userId},recipient_id.eq.${user.user.id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setMessages(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch messages",
        variant: "destructive"
      });
    }
  };

  const sendMessage = async (recipientId: string, messageText: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      const { error } = await supabase
        .from('direct_messages')
        .insert({
          sender_id: user.user.id,
          recipient_id: recipientId,
          message: messageText
        });

      if (error) throw error;

      await fetchMessages(recipientId);
      await fetchConversations();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    }
  };

  const markAsRead = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('direct_messages')
        .update({ read: true })
        .eq('id', messageId);

      if (error) throw error;

      setMessages(prev => 
        prev.map(m => m.id === messageId ? { ...m, read: true } : m)
      );
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark message as read",
        variant: "destructive"
      });
    }
  };

  const markConversationNotificationsRead = async (senderId: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Mark all unread messages from this sender as read
      await supabase
        .from('direct_messages')
        .update({ read: true })
        .eq('sender_id', senderId)
        .eq('recipient_id', user.user.id)
        .eq('read', false);

      // Mark related message notifications as read
      await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.user.id)
        .eq('type', 'message')
        .eq('read', false);

      await fetchConversations();
    } catch (error) {
      console.error('Error marking conversation notifications as read:', error);
    }
  };

  useEffect(() => {
    fetchConversations();

    // Set up real-time subscription
    const channel = supabase
      .channel('direct_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages'
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    conversations,
    messages,
    loading,
    fetchMessages,
    sendMessage,
    markAsRead,
    markConversationNotificationsRead,
    refetch: fetchConversations
  };
};