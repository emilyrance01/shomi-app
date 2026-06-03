import { useState, useEffect } from 'react';
import { Search, Users, MessageSquare, ArrowLeft } from 'lucide-react';

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChatInterface } from '@/components/ChatInterface';
import { FriendDiscovery } from '@/components/FriendDiscovery';

import { useAuth } from '@/hooks/useAuth';
import { useDirectMessages } from '@/hooks/useDirectMessages';
import { useGroupChats } from '@/hooks/useGroupChats';
import { useMessages } from '@/hooks/useMessages';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import NotificationsPanel from '@/components/NotificationsPanel';
import { supabase } from '@/integrations/supabase/client';

const Messages = () => {
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [view, setView] = useState<'list' | 'chat' | 'discovery'>('list');
  const [activeTab, setActiveTab] = useState<'groups' | 'direct'>('direct');
  const [query, setQuery] = useState('');
  const [profileCache, setProfileCache] = useState<Record<string, { display_name: string; avatar_url?: string | null }>>({});
  
  
  const { user } = useAuth();
  
  // Direct messages
  const { 
    conversations, 
    messages: directMessages, 
    loading: dmLoading, 
    fetchMessages: fetchDirectMessages, 
    sendMessage: sendDirectMessage,
    markConversationNotificationsRead
  } = useDirectMessages();
  
  // Group chats
  const {
    groupChats,
    messages: groupMessages,
    loading: groupLoading,
    fetchGroupMessages,
    sendMessage: sendGroupMessage
  } = useGroupChats();

  // Friends (accepted follows) for new message
  const { friends } = useMessages();

  // Pre-fetch current user's profile on mount
  useEffect(() => {
    if (user) ensureProfiles([user.id]);
  }, [user]);

  // Fetch and cache profiles for chat participants
  const ensureProfiles = async (userIds: string[]) => {
    const missing = userIds.filter(id => !profileCache[id]);
    if (missing.length === 0) return;
    const { data } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url')
      .in('user_id', missing);
    if (data) {
      setProfileCache(prev => {
        const next = { ...prev };
        data.forEach(p => { next[p.user_id] = { display_name: p.display_name || 'User', avatar_url: p.avatar_url }; });
        return next;
      });
    }
  };

  const handleChatSelect = async (chat: any, type: 'group' | 'direct') => {
    setSelectedChat({ ...chat, type });
    setView('chat');
    
    if (type === 'group') {
      await fetchGroupMessages(chat.id);
    } else {
      await fetchDirectMessages(chat.user_id);
      await markConversationNotificationsRead(chat.user_id);
      // Pre-fetch profiles for both users
      if (user) await ensureProfiles([user.id, chat.user_id]);
    }
  };

  const handleBackToList = () => {
    setView('list');
    setSelectedChat(null);
  };

  const handleSendMessage = async (chatId: string, message: string) => {
    if (selectedChat?.type === 'group') {
      const result = await sendGroupMessage(chatId, message);
      return { data: null, error: result?.error || null };
    } else {
      await sendDirectMessage(chatId, message);
      return { data: null, error: null };
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-background">
        <div className="p-4 text-center py-12">
          <p className="text-muted-foreground">Please log in to view your messages.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/auth">Log In</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Show chat interface if a chat is selected
  if (view === 'chat' && selectedChat) {
    // Transform messages to match ChatInterface expectations
    const transformedMessages = selectedChat.type === 'group' 
      ? groupMessages.map(msg => ({
          ...msg,
          group_id: selectedChat.id,
          user_profile: msg.user_profile
        }))
      : directMessages.map(msg => ({
          ...msg,
          user_id: msg.sender_id,
          group_id: selectedChat.id || '',
          user_profile: {
            display_name: profileCache[msg.sender_id]?.display_name || 'User',
            avatar_url: profileCache[msg.sender_id]?.avatar_url,
          }
        }));

    return (
      <ChatInterface
        groupChat={selectedChat}
        messages={transformedMessages}
        onBack={handleBackToList}
        onSendMessage={handleSendMessage}
        loading={selectedChat.type === 'group' ? groupLoading : dmLoading}
      />
    );
  }

  // Show friend discovery
  if (view === 'discovery') {
    return <FriendDiscovery onClose={() => setView('list')} />;
  }


  return (
    <div className="min-h-screen bg-gradient-background relative overflow-hidden">
      {/* Subtle spark watermark */}
      <div className="pointer-events-none absolute -top-6 right-0 opacity-25">
        <img
          src="/lovable-uploads/18ba2852-31da-405a-94c7-4dac818929af.png"
          alt=""
          className="w-40 md:w-56 select-none"
          loading="lazy"
        />
      </div>

      <div className="p-4 space-y-6 max-w-xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Messages</h1>
          <NotificationsPanel />
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
            placeholder="Search people..." 
            className="pl-9 rounded-xl" 
          />
        </div>

        {/* Search results - click to open or start conversation */}
        {query.trim() && (
          <div className="space-y-2">
            {friends
              .filter(f => f.display_name.toLowerCase().includes(query.toLowerCase()))
              .map((friend) => {
                const existingConvo = conversations.find(c => c.user_id === friend.user_id);
                return (
                  <Card key={friend.user_id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent
                      className="p-3 flex items-center gap-3"
                      onClick={() => {
                        handleChatSelect({ 
                          id: friend.user_id, 
                          user_id: friend.user_id, 
                          display_name: friend.display_name 
                        }, 'direct');
                        setQuery('');
                      }}
                    >
                      <Avatar className="h-10 w-10">
                        {friend.avatar_url && <AvatarImage src={friend.avatar_url} />}
                        <AvatarFallback>{friend.display_name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <span className="font-medium">{friend.display_name}</span>
                        <p className="text-xs text-muted-foreground">
                          {existingConvo ? 'Open conversation' : 'Start new conversation'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            {friends.filter(f => f.display_name.toLowerCase().includes(query.toLowerCase())).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No people found</p>
            )}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="direct">
              <MessageSquare className="h-4 w-4 mr-1" />
              Chats
            </TabsTrigger>
            <TabsTrigger value="groups">
              <Users className="h-4 w-4 mr-1" />
              Groups
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="groups" className="space-y-3">
            {groupChats.length > 0 ? (
              <div className="space-y-3">
                {groupChats
                  .filter((c) => c.name?.toLowerCase().includes(query.toLowerCase()) || 
                    c.last_message?.message?.toLowerCase().includes(query.toLowerCase()))
                  .map((chat) => (
                  <Card key={chat.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardContent 
                      className="p-4"
                      onClick={() => handleChatSelect(chat, 'group')}
                    >
                      <div className="flex items-start gap-3">
                        <div className="bg-primary/10 p-2 rounded-full mt-0.5">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="font-medium text-foreground truncate">{chat.name}</h3>
                            {chat.last_message && (
                              <span className="text-xs text-muted-foreground">
                                {formatTime(chat.last_message.created_at)}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {chat.member_count} member{chat.member_count !== 1 ? 's' : ''}
                          </p>
                          {chat.last_message && (
                            <p className="text-sm text-muted-foreground truncate mt-1">
                              <span className="font-medium">{chat.last_message.user_name}:</span> {chat.last_message.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">No group chats yet</h2>
                <p className="text-muted-foreground mb-4">
                  Create group chats by clicking "Going With" on events
                </p>
                <Button variant="outline" asChild>
                  <Link to="/dashboard">Browse Events</Link>
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="direct" className="space-y-3">
            
            {conversations.length > 0 ? (
              <div className="space-y-3">
                {conversations
                  .filter((c) => 
                    c.latest_message.message.toLowerCase().includes(query.toLowerCase()))
                  .map((conversation) => {
                    const friend = friends.find(f => f.user_id === conversation.user_id);
                    const friendName = friend?.display_name || conversation.profile?.display_name || 'User';
                    const avatarUrl = friend?.avatar_url || conversation.profile?.avatar_url;
                    return (
                    <Card key={conversation.user_id} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent 
                        className="p-4"
                        onClick={() => handleChatSelect({ 
                          ...conversation, 
                          id: conversation.user_id, 
                          display_name: friendName,
                          profile: { display_name: friendName, avatar_url: avatarUrl }
                        }, 'direct')}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            {avatarUrl && <AvatarImage src={avatarUrl} />}
                            <AvatarFallback>
                              {friendName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h3 className="font-medium truncate">{friendName}</h3>
                              <span className="text-xs text-muted-foreground">
                                {formatTime(conversation.latest_message.created_at)}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {conversation.latest_message.message}
                            </p>
                            {conversation.unread_count > 0 && (
                              <div className="inline-flex items-center justify-center w-5 h-5 text-xs font-medium bg-primary text-primary-foreground rounded-full mt-1">
                                {conversation.unread_count}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );})}
              </div>
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">No conversations yet</h2>
                <p className="text-muted-foreground mb-4">
                  Follow people and start chatting once they accept. Use the search bar above to find someone.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

    </div>
  );
};

export default Messages;