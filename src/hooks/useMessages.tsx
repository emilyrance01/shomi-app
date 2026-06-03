import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface GroupChat {
  id: string;
  name: string;
  event_id: string;
  creator_id: string;
  created_at: string;
  member_count: number;
  last_message?: {
    message: string;
    created_at: string;
    user_name: string;
  };
}

interface Message {
  id: string;
  message: string;
  user_id: string;
  group_id: string;
  created_at: string;
  user_profile?: {
    display_name: string;
    email?: string;
  };
}

interface Friend {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string | null;
  email?: string;
  is_following: boolean;
  is_followed_by: boolean;
}

export function useMessages() {
  const [groupChats, setGroupChats] = useState<GroupChat[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchGroupChats();
      fetchFriends();
    } else {
      setGroupChats([]);
      setFriends([]);
      setMessages([]);
    }
  }, [user]);

  const fetchGroupChats = async () => {
    if (!user) return;

    try {
      // First get groups the user is a member of
      const { data: memberGroups, error: memberError } = await supabase
        .from('event_group_members')
        .select('group_id')
        .eq('user_id', user.id);

      if (memberError) throw memberError;

      if (!memberGroups || memberGroups.length === 0) {
        setGroupChats([]);
        return;
      }

      const groupIds = memberGroups.map(m => m.group_id);

      // Get group details
      const { data: groups, error: groupsError } = await supabase
        .from('event_groups')
        .select('*')
        .in('id', groupIds)
        .order('created_at', { ascending: false });

      if (groupsError) throw groupsError;

      // Get member counts for each group
      const processedChats: GroupChat[] = [];

      for (const group of groups || []) {
        const { data: members, error: membersError } = await supabase
          .from('event_group_members')
          .select('user_id')
          .eq('group_id', group.id);

        if (membersError) throw membersError;

        // Get last message
        const { data: lastMessage, error: messageError } = await supabase
          .from('group_messages')
          .select(`
            message,
            created_at,
            user_id
          `)
          .eq('group_id', group.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        let lastMessageData;
        if (!messageError && lastMessage) {
          // Get user profile for last message
          const { data: userProfile } = await supabase
            .from('profiles')
            .select('display_name')
            .eq('user_id', lastMessage.user_id)
            .single();

          lastMessageData = {
            message: lastMessage.message,
            created_at: lastMessage.created_at,
            user_name: userProfile?.display_name || 'Unknown'
          };
        }

        processedChats.push({
          id: group.id,
          name: group.name || 'Event Group',
          event_id: group.event_id,
          creator_id: group.creator_id,
          created_at: group.created_at,
          member_count: members?.length || 0,
          last_message: lastMessageData
        });
      }

      setGroupChats(processedChats);
    } catch (error) {
      console.error('Error fetching group chats:', error);
    }
  };

  const fetchFriends = async () => {
    if (!user) return;

    try {
      // Get accepted follows (people user follows who accepted)
      const { data: followsData, error: followsError } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id)
        .eq('status', 'accepted');

      if (followsError) throw followsError;

      const followingIds = (followsData || []).map(f => f.following_id);

      if (followingIds.length === 0) {
        setFriends([]);
        return;
      }

      // Get profiles for followed users
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', followingIds);

      if (error) throw error;

      const friendsList: Friend[] = (profiles || []).map(profile => ({
        id: profile.user_id,
        user_id: profile.user_id,
        display_name: profile.display_name || 'Unknown',
        avatar_url: profile.avatar_url,
        is_following: true,
        is_followed_by: false
      }));

      setFriends(friendsList);
    } catch (error) {
      console.error('Error fetching friends:', error);
    }
  };

  const fetchMessages = async (groupId: string) => {
    if (!user) return;

    setLoading(true);
    try {
      const { data: messages, error } = await supabase
        .from('group_messages')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const processedMessages: Message[] = [];

      for (const msg of messages || []) {
        // Get user profile for each message
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('user_id', msg.user_id)
          .single();

        processedMessages.push({
          id: msg.id,
          message: msg.message,
          user_id: msg.user_id,
          group_id: msg.group_id,
          created_at: msg.created_at,
          user_profile: userProfile ? {
            display_name: userProfile.display_name || 'Unknown',
          } : undefined
        });
      }

      setMessages(processedMessages);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (groupId: string, message: string) => {
    if (!user || !message.trim()) return { data: null, error: new Error('Invalid input') };

    try {
      const { data, error } = await supabase
        .from('group_messages')
        .insert({
          group_id: groupId,
          user_id: user.id,
          message: message.trim()
        })
        .select()
        .single();

      if (error) throw error;

      // Get user profile
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('user_id', user.id)
        .single();

      const newMessage: Message = {
        id: data.id,
        message: data.message,
        user_id: data.user_id,
        group_id: data.group_id,
        created_at: data.created_at,
        user_profile: userProfile ? {
          display_name: userProfile.display_name || 'Unknown',
        } : undefined
      };

      setMessages(prev => [...prev, newMessage]);
      return { data: newMessage, error: null };
    } catch (error) {
      console.error('Error sending message:', error);
      return { data: null, error };
    }
  };

  const followUser = async (userIdToFollow: string) => {
    if (!user) return { error: new Error('User not authenticated') };

    try {
      const { error } = await supabase
        .from('user_follows')
        .insert({
          follower_id: user.id,
          following_id: userIdToFollow
        });

      if (error) throw error;

      await fetchFriends(); // Refresh friends list
      return { error: null };
    } catch (error) {
      console.error('Error following user:', error);
      return { error };
    }
  };

  const unfollowUser = async (userIdToUnfollow: string) => {
    if (!user) return { error: new Error('User not authenticated') };

    try {
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', userIdToUnfollow);

      if (error) throw error;

      await fetchFriends(); // Refresh friends list
      return { error: null };
    } catch (error) {
      console.error('Error unfollowing user:', error);
      return { error };
    }
  };

  return {
    groupChats,
    friends,
    messages,
    loading,
    fetchGroupChats,
    fetchFriends,
    fetchMessages,
    sendMessage,
    followUser,
    unfollowUser
  };
}