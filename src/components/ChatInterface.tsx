import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: string;
  message: string;
  user_id: string;
  group_id: string;
  created_at: string;
  user_profile?: {
    display_name: string;
    email?: string;
    avatar_url?: string;
  };
}

interface GroupChat {
  id: string;
  name: string;
  event_id: string;
  creator_id: string;
  created_at: string;
  member_count: number;
}

interface ChatInterfaceProps {
  groupChat: GroupChat & {
    type?: 'group' | 'direct';
    display_name?: string;
    profile?: {
      avatar_url?: string | null;
      display_name?: string;
    };
  };
  messages: Message[];
  onBack: () => void;
  onSendMessage: (groupId: string, message: string) => Promise<{ data: any; error: any }>;
  loading: boolean;
}

export function ChatInterface({ 
  groupChat, 
  messages, 
  onBack, 
  onSendMessage, 
  loading 
}: ChatInterfaceProps) {
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const { error } = await onSendMessage(groupChat.id, newMessage);
      if (error) {
        toast({
          title: "Error",
          description: "Failed to send message. Please try again.",
          variant: "destructive",
        });
      } else {
        setNewMessage('');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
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

  return (
    <div className="flex flex-col h-[100dvh] bg-gradient-background">
      {/* Header */}
      <div className="bg-card/80 backdrop-blur-sm border-b border-primary/20 p-4 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 flex-1">
          {groupChat.type === 'direct' ? (
            <Avatar className="h-9 w-9">
              {groupChat.profile?.avatar_url && (
                <AvatarImage src={groupChat.profile.avatar_url} />
              )}
              <AvatarFallback>
                {(groupChat.display_name || groupChat.name)?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="bg-primary/10 p-2 rounded-full">
              <Users className="h-5 w-5 text-primary" />
            </div>
          )}
          <div>
            <h2 className="font-semibold text-foreground">
              {groupChat.type === 'direct' ? (groupChat.display_name || groupChat.name) : groupChat.name}
            </h2>
            {groupChat.type !== 'direct' && (
              <p className="text-sm text-muted-foreground">
                {groupChat.member_count} member{groupChat.member_count !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground">Loading messages...</div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground">No messages yet. Be the first to say something!</div>
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.user_id === user?.id;
              return (
                <div
                  key={message.id}
                  className={`flex gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    {message.user_profile?.avatar_url && (
                      <AvatarImage src={message.user_profile.avatar_url} />
                    )}
                    <AvatarFallback className="text-xs">
                      {message.user_profile?.display_name?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`flex-1 max-w-[70%] ${isOwn ? 'text-right' : 'text-left'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground">
                        {isOwn ? 'You' : (message.user_profile?.display_name || 'Unknown')}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTime(message.created_at)}
                      </span>
                    </div>
                    <div
                      className={`inline-block px-3 py-2 rounded-lg ${
                        isOwn
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {message.message}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t border-primary/20 p-3 bg-card/50 backdrop-blur-sm pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={sending}
            className="flex-1"
          />
          <Button type="submit" disabled={!newMessage.trim() || sending}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}