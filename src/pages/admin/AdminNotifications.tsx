import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Send, Users, UserCheck, Building, Megaphone } from 'lucide-react';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';

interface NotificationTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
  type: 'announcement' | 'welcome' | 'approval' | 'event_update';
}

const defaultTemplates: NotificationTemplate[] = [
  {
    id: '1',
    name: 'Welcome Message',
    subject: 'Welcome to Shomi Events!',
    content: 'Welcome to Shomi Events! We\'re excited to have you join our community of event enthusiasts.',
    type: 'welcome'
  },
  {
    id: '2',
    name: 'Host Application Approved',
    subject: 'Your host application has been approved!',
    content: 'Congratulations! Your application to become a host on Shomi Events has been approved.',
    type: 'approval'
  },
  {
    id: '3',
    name: 'General Announcement',
    subject: 'Important Update from Shomi Events',
    content: 'We have an important announcement to share with our community.',
    type: 'announcement'
  }
];

export const AdminNotifications = () => {
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(null);
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<'all' | 'users' | 'hosts' | 'custom'>('all');
  const [sendEmail, setSendEmail] = useState(true);
  const [sendPush, setSendPush] = useState(false);
  const [sending, setSending] = useState(false);

  const handleTemplateSelect = (template: NotificationTemplate) => {
    setSelectedTemplate(template);
    setSubject(template.subject);
    setContent(template.content);
  };

  const handleSendNotification = async () => {
    if (!subject.trim() || !content.trim()) {
      toast.error('Please fill in both subject and content');
      return;
    }

    setSending(true);
    try {
      // Here you would typically call an edge function to send the notifications
      // For now, we'll simulate the process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success('Notification sent successfully!');
      
      // Reset form
      setSubject('');
      setContent('');
      setSelectedTemplate(null);
      setAudience('all');
    } catch (error) {
      console.error('Error sending notification:', error);
      toast.error('Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const getAudienceInfo = () => {
    switch (audience) {
      case 'all':
        return { icon: Users, label: 'All Users', description: 'Send to all registered users and hosts' };
      case 'users':
        return { icon: UserCheck, label: 'Users Only', description: 'Send to regular users (not hosts)' };
      case 'hosts':
        return { icon: Building, label: 'Hosts Only', description: 'Send to verified hosts only' };
      case 'custom':
        return { icon: Users, label: 'Custom Selection', description: 'Choose specific users or groups' };
      default:
        return { icon: Users, label: 'All Users', description: 'Send to all registered users and hosts' };
    }
  };

  const audienceInfo = getAudienceInfo();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notifications & Announcements</h1>
        <p className="text-muted-foreground">
          Send messages and notifications to users on the platform
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Templates */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Message Templates
            </CardTitle>
            <CardDescription>
              Pre-made templates for common notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {defaultTemplates.map((template) => (
              <div
                key={template.id}
                className={`p-3 border rounded-lg cursor-pointer transition-colors hover:bg-muted/50 ${
                  selectedTemplate?.id === template.id ? 'border-primary bg-muted/50' : ''
                }`}
                onClick={() => handleTemplateSelect(template)}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-sm">{template.name}</h4>
                  <Badge variant="outline" className="text-xs">
                    {template.type.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {template.content}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Compose Message */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5" />
              Compose Notification
            </CardTitle>
            <CardDescription>
              Create and send notifications to users
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Audience Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Audience</label>
              <Select value={audience} onValueChange={(value: any) => setAudience(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users & Hosts</SelectItem>
                  <SelectItem value="users">Users Only</SelectItem>
                  <SelectItem value="hosts">Hosts Only</SelectItem>
                  <SelectItem value="custom">Custom Selection</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <audienceInfo.icon className="h-4 w-4" />
                <span>{audienceInfo.description}</span>
              </div>
            </div>

            {/* Delivery Method */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Delivery Method</label>
              <div className="flex flex-col gap-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="email"
                    checked={sendEmail}
                    onCheckedChange={(checked) => setSendEmail(checked === true)}
                  />
                  <label htmlFor="email" className="text-sm">
                    Email notification
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="push"
                    checked={sendPush}
                    onCheckedChange={(checked) => setSendPush(checked === true)}
                  />
                  <label htmlFor="push" className="text-sm">
                    Push notification (in-app)
                  </label>
                </div>
              </div>
            </div>

            {/* Subject */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Input
                placeholder="Enter notification subject..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Message Content</label>
              <Textarea
                placeholder="Enter your message content..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
              />
            </div>

            {/* Send Button */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setSubject('');
                  setContent('');
                  setSelectedTemplate(null);
                }}
              >
                Clear
              </Button>
              <Button
                onClick={handleSendNotification}
                disabled={!subject.trim() || !content.trim() || sending || (!sendEmail && !sendPush)}
              >
                <Send className="h-4 w-4 mr-2" />
                {sending ? 'Sending...' : 'Send Notification'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Notifications</CardTitle>
          <CardDescription>
            Recently sent notifications and announcements
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            No recent notifications sent
          </div>
        </CardContent>
      </Card>
    </div>
  );
};