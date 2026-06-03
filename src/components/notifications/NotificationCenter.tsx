import { Bell, X, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useNotificationManager, NotificationData } from "@/hooks/useNotificationManager";
import { cn } from "@/lib/utils";

interface NotificationItemProps {
  notification: NotificationData;
  onMarkAsRead: (id: string) => void;
  onAction: (notification: NotificationData) => void;
}

function NotificationItem({ notification, onMarkAsRead, onAction }: NotificationItemProps) {
  const { getNotificationIcon, getTimeAgo } = useNotificationManager();

  const handleClick = () => {
    if (!notification.read) {
      onMarkAsRead(notification.id);
    }
    onAction(notification);
  };

  return (
    <div
      className={cn(
        "p-4 cursor-pointer transition-colors hover:bg-accent/50 border-l-4",
        notification.read ? "border-l-transparent" : "border-l-primary bg-accent/20"
      )}
      onClick={handleClick}
    >
      <div className="flex items-start space-x-3">
        <div className="text-lg">{getNotificationIcon(notification.type)}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className={cn(
              "text-sm font-medium",
              !notification.read && "text-primary"
            )}>
              {notification.title}
            </h4>
            {!notification.read && (
              <div className="h-2 w-2 bg-primary rounded-full flex-shrink-0" />
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
            {notification.message}
          </p>
          <span className="text-xs text-muted-foreground mt-2 block">
            {getTimeAgo(notification.created_at)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function NotificationCenter() {
  const {
    notifications,
    groupedNotifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead
  } = useNotificationManager();

  const handleNotificationAction = (notification: NotificationData) => {
    if (notification.action_url) {
      window.location.href = notification.action_url;
    }
  };

  const eventNotifications = notifications.filter(n => 
    ['event_reminder', 'event_invitation', 'event_update'].includes(n.type)
  );

  const socialNotifications = notifications.filter(n => 
    ['social_activity', 'friend_request', 'message'].includes(n.type)
  );

  const systemNotifications = notifications.filter(n => n.type === 'system');

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <div className="flex items-center justify-between">
            <div>
              <SheetTitle>Notifications</SheetTitle>
              <SheetDescription>
                Stay updated with your events and social activity
              </SheetDescription>
            </div>
            <Button variant="ghost" size="icon" asChild>
              <a href="/settings?tab=notifications">
                <Settings className="h-4 w-4" />
              </a>
            </Button>
          </div>
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                Mark all read
              </Button>
            </div>
          )}
        </SheetHeader>

        {loading ? (
          <div className="space-y-4 mt-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-16 bg-muted rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Bell className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No notifications yet</h3>
            <p className="text-sm text-muted-foreground">
              You'll see updates about events, friends, and more here
            </p>
          </div>
        ) : (
          <Tabs defaultValue="all" className="mt-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="text-xs">
                All
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 w-4 p-0 text-xs">
                    {unreadCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="events" className="text-xs">
                Events
                {eventNotifications.filter(n => !n.read).length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 w-4 p-0 text-xs">
                    {eventNotifications.filter(n => !n.read).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="social" className="text-xs">
                Social
                {socialNotifications.filter(n => !n.read).length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 w-4 p-0 text-xs">
                    {socialNotifications.filter(n => !n.read).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="system" className="text-xs">
                System
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <ScrollArea className="h-[calc(100vh-200px)]">
                {notifications.map((notification, index) => (
                  <div key={notification.id}>
                    <NotificationItem
                      notification={notification}
                      onMarkAsRead={markAsRead}
                      onAction={handleNotificationAction}
                    />
                    {index < notifications.length - 1 && <Separator />}
                  </div>
                ))}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="events" className="mt-4">
              <ScrollArea className="h-[calc(100vh-200px)]">
                {eventNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No event notifications
                  </div>
                ) : (
                  eventNotifications.map((notification, index) => (
                    <div key={notification.id}>
                      <NotificationItem
                        notification={notification}
                        onMarkAsRead={markAsRead}
                        onAction={handleNotificationAction}
                      />
                      {index < eventNotifications.length - 1 && <Separator />}
                    </div>
                  ))
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="social" className="mt-4">
              <ScrollArea className="h-[calc(100vh-200px)]">
                {socialNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No social notifications
                  </div>
                ) : (
                  socialNotifications.map((notification, index) => (
                    <div key={notification.id}>
                      <NotificationItem
                        notification={notification}
                        onMarkAsRead={markAsRead}
                        onAction={handleNotificationAction}
                      />
                      {index < socialNotifications.length - 1 && <Separator />}
                    </div>
                  ))
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="system" className="mt-4">
              <ScrollArea className="h-[calc(100vh-200px)]">
                {systemNotifications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No system notifications
                  </div>
                ) : (
                  systemNotifications.map((notification, index) => (
                    <div key={notification.id}>
                      <NotificationItem
                        notification={notification}
                        onMarkAsRead={markAsRead}
                        onAction={handleNotificationAction}
                      />
                      {index < systemNotifications.length - 1 && <Separator />}
                    </div>
                  ))
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}