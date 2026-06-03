import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface GroupChat {
  id: string;
  name: string;
  description?: string;
  event_id?: string;
  creator_id: string;
  created_at: string;
  member_count: number;
  last_message?: {
    id: string;
    message: string;
    user_id: string;
    user_name: string;
    created_at: string;
  };
  is_member: boolean;
  is_private: boolean;
}

export interface GroupMember {
  id: string;
  user_id: string;
  group_id: string;
  joined_at: string;
  role: 'member' | 'admin' | 'moderator';
  user_profile: {
    display_name: string;
    avatar_url?: string;
  };
}

export interface GroupMessage {
  id: string;
  message: string;
  user_id: string;
  group_id: string;
  created_at: string;
  user_profile?: {
    display_name: string;
    avatar_url?: string;
  };
}

export function useGroupChats() {
  const { user } = useAuth();
  const [groupChats, setGroupChats] = useState<GroupChat[]>([]);
  const [currentGroup, setCurrentGroup] = useState<GroupChat | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchGroupChats = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get groups where user is a member
      const { data: userGroups } = await supabase
        .from('event_group_members')
        .select('group_id')
        .eq('user_id', user.id);

      const groupIds = userGroups?.map(g => g.group_id) || [];

      if (groupIds.length === 0) {
        setGroupChats([]);
        setLoading(false);
        return;
      }

      // Get group details with member counts and last messages
      const { data: groups, error } = await supabase
        .from('event_groups')
        .select(`
          id,
          name,
          event_id,
          creator_id,
          created_at
        `)
        .in('id', groupIds)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get member counts and last messages for each group
      const groupsWithDetails = await Promise.all(
        (groups || []).map(async (group) => {
          // Get member count
          const { count: memberCount } = await supabase
            .from('event_group_members')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', group.id);

          // Get last message
          const { data: lastMessage } = await supabase
            .from('group_messages')
            .select(`
              id,
              message,
              user_id,
              created_at,
              profiles!inner(display_name)
            `)
            .eq('group_id', group.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          return {
            ...group,
            member_count: memberCount || 0,
            last_message: lastMessage ? {
              id: lastMessage.id,
              message: lastMessage.message,
              user_id: lastMessage.user_id,
              user_name: (lastMessage.profiles as any)?.display_name || 'User',
              created_at: lastMessage.created_at
            } : undefined,
            is_member: true,
            is_private: false
          } as GroupChat;
        })
      );

      setGroupChats(groupsWithDetails);
    } catch (error) {
      console.error('Error fetching group chats:', error);
      toast({
        title: "Error",
        description: "Failed to load group chats",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createGroupChat = async (name: string, description?: string, eventId?: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      // Create the group
      const { data: group, error: groupError } = await supabase
        .from('event_groups')
        .insert({
          name,
          event_id: eventId,
          creator_id: user.id
        })
        .select()
        .single();

      if (groupError) throw groupError;

      // Add creator as first member
      const { error: memberError } = await supabase
        .from('event_group_members')
        .insert({
          group_id: group.id,
          user_id: user.id
        });

      if (memberError) throw memberError;

      await fetchGroupChats();

      toast({
        title: "Success",
        description: "Group chat created successfully"
      });

      return { data: group, error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create group chat",
        variant: "destructive"
      });
      return { data: null, error };
    }
  };

  const joinGroup = async (groupId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase
        .from('event_group_members')
        .insert({
          group_id: groupId,
          user_id: user.id
        });

      if (error) throw error;

      await fetchGroupChats();

      toast({
        title: "Success",
        description: "Joined group successfully"
      });

      return { error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to join group",
        variant: "destructive"
      });
      return { error };
    }
  };

  const leaveGroup = async (groupId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase
        .from('event_group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (error) throw error;

      setGroupChats(prev => prev.filter(g => g.id !== groupId));

      toast({
        title: "Success",
        description: "Left group successfully"
      });

      return { error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to leave group",
        variant: "destructive"
      });
      return { error };
    }
  };

  const fetchGroupMessages = async (groupId: string) => {
    try {
      const { data, error } = await supabase
        .from('group_messages')
        .select(`
          id,
          message,
          user_id,
          group_id,
          created_at,
          profiles!inner(display_name, avatar_url)
        `)
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const messagesWithProfiles = (data || []).map(msg => ({
        ...msg,
        user_profile: {
          display_name: (msg.profiles as any)?.display_name || 'User',
          avatar_url: (msg.profiles as any)?.avatar_url
        }
      }));

      setMessages(messagesWithProfiles);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive"
      });
    }
  };

  const sendMessage = async (groupId: string, message: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase
        .from('group_messages')
        .insert({
          group_id: groupId,
          user_id: user.id,
          message
        });

      if (error) throw error;

      // Refresh messages
      await fetchGroupMessages(groupId);

      return { error: null };
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
      return { error };
    }
  };

  const fetchGroupMembers = async (groupId: string) => {
    try {
      const { data, error } = await supabase
        .from('event_group_members')
        .select(`
          id,
          user_id,
          group_id,
          joined_at,
          profiles!inner(display_name, avatar_url)
        `)
        .eq('group_id', groupId);

      if (error) throw error;

      const membersWithProfiles = (data || []).map(member => ({
        ...member,
        role: (member.user_id === currentGroup?.creator_id ? 'admin' : 'member') as 'admin' | 'member' | 'moderator',
        user_profile: {
          display_name: (member.profiles as any)?.display_name || 'User',
          avatar_url: (member.profiles as any)?.avatar_url
        }
      })) as GroupMember[];

      setMembers(membersWithProfiles);
    } catch (error) {
      console.error('Error fetching group members:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchGroupChats();

      // Set up real-time subscriptions
      const messagesChannel = supabase
        .channel('group_messages')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'group_messages'
          },
          () => {
            if (currentGroup) {
              fetchGroupMessages(currentGroup.id);
            }
            fetchGroupChats(); // Update last message in chat list
          }
        )
        .subscribe();

      const membersChannel = supabase
        .channel('group_members')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'event_group_members'
          },
          () => {
            fetchGroupChats();
            if (currentGroup) {
              fetchGroupMembers(currentGroup.id);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(messagesChannel);
        supabase.removeChannel(membersChannel);
      };
    }
  }, [user, currentGroup]);

  return {
    groupChats,
    currentGroup,
    members,
    messages,
    loading,
    setCurrentGroup,
    fetchGroupChats,
    createGroupChat,
    joinGroup,
    leaveGroup,
    fetchGroupMessages,
    sendMessage,
    fetchGroupMembers
  };
}