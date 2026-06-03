import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Send, ArrowLeft } from 'lucide-react';
import { useHostMessages } from '@/hooks/useHostMessages';
import { useHostAuth } from '@/hooks/useHostAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function HostMessages() {
  const { user } = useHostAuth();
  const { toast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  
  const {
    conversations,
    currentConversation,
    loading,
    sending,
    fetchConversationMessages,
    sendMessage
  } = useHostMessages(user?.id);

  const handleSelectConversation = async (senderId: string) => {
    setSelectedConversation(senderId);
    await fetchConversationMessages(senderId);
  };

  const handleSendMessage = async () => {
    if (!selectedConversation || !messageText.trim()) return;
    
    try {
      await sendMessage(selectedConversation, messageText);
      setMessageText('');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] max-w-6xl mx-auto">
      {/* Conversations List */}
      <Card className={cn(
        "w-full md:w-96 md:mr-4 border-r",
        selectedConversation && "hidden md:block"
      )}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Messages
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-12rem)]">
            {conversations.length === 0 ? (
              <div className="p-6 text-center">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="font-medium mb-2">No messages yet</h3>
                <p className="text-sm text-muted-foreground">
                  When users send you messages, they'll appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conversation) => (
                  <div
                    key={conversation.sender_id}
                    className={cn(
                      "flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors border-b border-border/50",
                      selectedConversation === conversation.sender_id && "bg-muted"
                    )}
                    onClick={() => handleSelectConversation(conversation.sender_id)}
                  >
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={conversation.sender_profile?.avatar_url || undefined} />
                      <AvatarFallback>
                        {conversation.sender_profile?.display_name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium truncate">
                          {conversation.sender_profile?.display_name || 'Unknown User'}
                        </h4>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(conversation.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground truncate">
                          {conversation.message}
                        </p>
                        {conversation.unread_count > 0 && (
                          <Badge variant="default" className="ml-2 h-5 w-5 p-0 text-xs">
                            {conversation.unread_count}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat Area */}
      {selectedConversation ? (
        <Card className="flex-1 flex flex-col">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              {currentConversation.length > 0 && (
                <>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={currentConversation[0].sender_profile?.avatar_url || undefined} />
                    <AvatarFallback>
                      {currentConversation[0].sender_profile?.display_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium">
                      {currentConversation[0].sender_profile?.display_name || 'Unknown User'}
                    </h3>
                  </div>
                </>
              )}
            </div>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col p-0">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {currentConversation.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-2",
                      message.sender_id === user?.id ? "justify-end" : "justify-start"
                    )}
                  >
                    {message.sender_id !== user?.id && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={message.sender_profile?.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {message.sender_profile?.display_name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={cn(
                        "max-w-[70%] rounded-lg p-3",
                        message.sender_id === user?.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      )}
                    >
                      <p className="text-sm">{message.message}</p>
                      <span className={cn(
                        "text-xs mt-1 block",
                        message.sender_id === user?.id
                          ? "text-primary-foreground/70"
                          : "text-muted-foreground"
                      )}>
                        {formatTime(message.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            
            {/* Message Input */}
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your message..."
                  onKeyPress={handleKeyPress}
                  disabled={sending}
                />
                <Button 
                  onClick={handleSendMessage} 
                  disabled={!messageText.trim() || sending}
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="flex-1 hidden md:flex items-center justify-center">
          <div className="text-center">
            <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
            <p className="text-muted-foreground">
              Choose a message from the left to start chatting
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}