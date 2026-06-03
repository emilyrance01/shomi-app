import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, ArrowLeft } from "lucide-react";
import { useDirectMessages } from "@/hooks/useDirectMessages";
import { formatDistanceToNow } from "date-fns";

interface MessagesListProps {
  selectedUserId?: string;
  onBack?: () => void;
}

export function MessagesList({ selectedUserId, onBack }: MessagesListProps) {
  const { conversations, messages, fetchMessages, sendMessage } = useDirectMessages();
  const [newMessage, setNewMessage] = useState("");
  const [currentConversation, setCurrentConversation] = useState<string | null>(selectedUserId || null);

  const handleConversationSelect = (userId: string) => {
    setCurrentConversation(userId);
    fetchMessages(userId);
  };

  const handleSendMessage = async () => {
    if (!currentConversation || !newMessage.trim()) return;
    
    await sendMessage(currentConversation, newMessage);
    setNewMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (currentConversation) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setCurrentConversation(null)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Avatar className="h-8 w-8">
              {conversations.find(c => c.user_id === currentConversation)?.profile?.avatar_url && (
                <AvatarImage src={conversations.find(c => c.user_id === currentConversation)!.profile!.avatar_url!} />
              )}
              <AvatarFallback>
                {conversations.find(c => c.user_id === currentConversation)?.profile?.display_name?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <CardTitle className="text-lg">
              {conversations.find(c => c.user_id === currentConversation)?.profile?.display_name || 'Conversation'}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col h-[500px]">
          <div className="flex-1 overflow-y-auto space-y-3 mb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.sender_id === currentConversation ? 'justify-start' : 'justify-end'
                }`}
              >
                <div
                  className={`max-w-[70%] p-3 rounded-lg ${
                    message.sender_id === currentConversation
                      ? 'bg-muted'
                      : 'bg-primary text-primary-foreground'
                  }`}
                >
                  <p className="text-sm">{message.message}</p>
                  <span className="text-xs opacity-70">
                    {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2">
            <Input
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1"
            />
            <Button onClick={handleSendMessage} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Messages</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {conversations.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No conversations yet
            </p>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation.user_id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer"
                onClick={() => handleConversationSelect(conversation.user_id)}
              >
                <Avatar>
                  {conversation.profile?.avatar_url && (
                    <AvatarImage src={conversation.profile.avatar_url} />
                  )}
                  <AvatarFallback>
                    {conversation.profile?.display_name?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium truncate">
                      {conversation.profile?.display_name || `User ${conversation.user_id.slice(0, 8)}`}
                    </p>
                    {conversation.unread_count > 0 && (
                      <Badge variant="secondary" className="ml-2">
                        {conversation.unread_count}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {conversation.latest_message.message}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(conversation.latest_message.created_at), { addSuffix: true })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}