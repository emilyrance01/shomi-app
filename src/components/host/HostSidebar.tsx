import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  Calendar,
  MapPin,
  BarChart3,
  Settings,
  Users,
  DollarSign,
  PlusCircle,
  LogOut,
  Menu,
  ChevronLeft,
  MessageSquare,
  UserCog,
  Shield,
  User,
  ArrowRightLeft
} from "lucide-react";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useHostAuth } from "@/hooks/useHostAuth";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";

const navigation = [
  { name: "Browse Events", href: "/", icon: MapPin },
  { name: "Dashboard", href: "/host/dashboard", icon: BarChart3 },
  { name: "Calendar", href: "/host/dashboard/events", icon: Calendar },
  { name: "Messages", href: "/host/dashboard/messages", icon: MessageSquare },
  { name: "Analytics", href: "/host/dashboard/analytics", icon: BarChart3 },
  { name: "Profile", href: "/host/dashboard/profile", icon: UserCog },
];

const quickActions = [
  { name: "Create Event", href: "/host/dashboard/events/new", icon: PlusCircle },
];

export function HostSidebar() {
  const sidebar = useSidebar();
  const collapsed = sidebar?.state === "collapsed";
  const { host } = useHostAuth();
  const { signOut } = useAuth();
  const { switchRole } = useUnifiedAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/host/dashboard") {
      return location.pathname === "/host/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  const getNavClass = (path: string) => {
    return isActive(path) 
      ? "bg-primary/10 text-primary border-r-2 border-primary" 
      : "hover:bg-accent/50 text-muted-foreground hover:text-foreground";
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <Sidebar className={collapsed ? "w-16" : "w-64"}>
      <SidebarHeader className="border-b border-border/50 p-4">
        {!collapsed && (
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold truncate">Host Portal</h2>
              {host && (
                <div className="flex items-center space-x-2">
                   <p className="text-sm text-muted-foreground truncate">
                     {host.organization_name}
                   </p>
                  <Badge 
                    variant={host.verification_status === 'verified' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {host.verification_status}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        )}
        <SidebarTrigger className={collapsed ? "mx-auto" : "ml-auto"}>
          {collapsed ? <Menu className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </SidebarTrigger>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.href} 
                      className={getNavClass(item.href)}
                      end={item.href === "/host/dashboard"}
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.name}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Quick Actions</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {quickActions.map((action) => (
                <SidebarMenuItem key={action.name}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={action.href}
                      className="hover:bg-primary/10 text-primary hover:text-primary"
                    >
                      <action.icon className="h-4 w-4" />
                      {!collapsed && <span>{action.name}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50 p-4">
        <div className="flex flex-col space-y-2">
          <SidebarMenuButton asChild>
            <NavLink 
              to="/host/dashboard/settings"
              className={getNavClass("/host/dashboard/settings")}
            >
              <Settings className="h-4 w-4" />
              {!collapsed && <span>Settings</span>}
            </NavLink>
          </SidebarMenuButton>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { switchRole('user'); navigate('/dashboard'); }}
            className="justify-start text-muted-foreground hover:text-foreground"
          >
            <User className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Switch to Personal</span>}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="justify-start text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Sign Out</span>}
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}