import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  read: boolean;
  created_at: string;
  sender_profile?: {
    display_name: string;
    avatar_url: string | null;
  };
}

export function useHostMessages(hostUserId?: string) {
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentConversation, setCurrentConversation] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (hostUserId) {
      fetchConversations();
      setupRealtimeSubscription();
    }
  }, [hostUserId]);

  const fetchConversations = async () => {
    if (!hostUserId) return;
    
    setLoading(true);
    try {
      // Get all messages where host is recipient, grouped by sender
      const { data: messages, error } = await supabase
        .from('direct_messages')
        .select(`
          id,
          sender_id,
          recipient_id,
          message,
          read,
          created_at
        `)
        .eq('recipient_id', hostUserId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get unique sender IDs
      const senderIds = [...new Set(messages?.map(m => m.sender_id) || [])];
      
      // Fetch sender profiles separately
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', senderIds);

      // Combine messages with profiles
      const messagesWithProfiles = messages?.map(message => ({
        ...message,
        sender_profile: profiles?.find(p => p.user_id === message.sender_id)
      })) || [];

      // Group messages by sender_id and get the latest message for each conversation
      const groupedConversations = messagesWithProfiles.reduce((acc: any, message: any) => {
        const senderId = message.sender_id;
        if (!acc[senderId] || new Date(message.created_at) > new Date(acc[senderId].created_at)) {
          acc[senderId] = {
            ...message,
            unread_count: messagesWithProfiles.filter(m => m.sender_id === senderId && !m.read).length
          };
        }
        return acc;
      }, {});

      setConversations(Object.values(groupedConversations || {}));
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationMessages = async (senderId: string) => {
    if (!hostUserId) return;
    
    try {
      const { data: messages, error } = await supabase
        .from('direct_messages')
        .select(`
          id,
          sender_id,
          recipient_id,
          message,
          read,
          created_at
        `)
        .or(`and(sender_id.eq.${senderId},recipient_id.eq.${hostUserId}),and(sender_id.eq.${hostUserId},recipient_id.eq.${senderId})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      // Get profiles for all participants
      const participantIds = [senderId, hostUserId];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', participantIds);

      // Combine messages with profiles
      const messagesWithProfiles = messages?.map(message => ({
        ...message,
        sender_profile: profiles?.find(p => p.user_id === message.sender_id)
      })) || [];
      
      setCurrentConversation(messagesWithProfiles as DirectMessage[]);
      
      // Mark messages as read
      await markMessagesAsRead(senderId);
    } catch (error) {
      console.error('Error fetching conversation:', error);
    }
  };

  const markMessagesAsRead = async (senderId: string) => {
    if (!hostUserId) return;
    
    try {
      await supabase
        .from('direct_messages')
        .update({ read: true })
        .eq('sender_id', senderId)
        .eq('recipient_id', hostUserId)
        .eq('read', false);
      
      // Refresh conversations to update unread count
      fetchConversations();
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const sendMessage = async (recipientId: string, message: string) => {
    if (!hostUserId || !message.trim()) return;
    
    setSending(true);
    try {
      const { error } = await supabase
        .from('direct_messages')
        .insert({
          sender_id: hostUserId,
          recipient_id: recipientId,
          message: message.trim()
        });

      if (error) throw error;
      
      // Refresh current conversation
      await fetchConversationMessages(recipientId);
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    } finally {
      setSending(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!hostUserId) return;

    const channel = supabase
      .channel('host-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `recipient_id=eq.${hostUserId}`
        },
        () => {
          fetchConversations();
          // If we're viewing a conversation, refresh it
          if (currentConversation.length > 0) {
            const senderId = currentConversation[0].sender_id === hostUserId 
              ? currentConversation[0].recipient_id 
              : currentConversation[0].sender_id;
            fetchConversationMessages(senderId);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  return {
    conversations,
    currentConversation,
    loading,
    sending,
    fetchConversationMessages,
    sendMessage,
    refetch: fetchConversations
  };
}