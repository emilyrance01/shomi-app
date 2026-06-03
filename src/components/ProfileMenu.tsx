import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { User, Settings, LogOut, History, Building2, ArrowRightLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export function ProfileMenu() {
  const { user, signOut } = useAuth();
  const { currentRole, hasRole, switchRole } = useUnifiedAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleSwitchToHost = () => {
    switchRole('host');
    navigate('/host/dashboard');
  };

  const handleSwitchToUser = () => {
    switchRole('user');
    navigate('/dashboard');
  };

  if (!user) {
    return (
      <Button variant="ghost" size="icon" asChild>
        <Link to="/auth">
          <User className="h-5 w-5" />
        </Link>
      </Button>
    );
  }

  // Get user's display name or email
  const displayName = user.user_metadata?.display_name || user.email?.split('@')[0] || 'User';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.user_metadata?.avatar_url} />
            <AvatarFallback className="text-xs">
              {displayName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{displayName}</p>
            <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            <Badge variant="outline" className="w-fit mt-1 text-xs capitalize">
              {currentRole === 'host' ? 'Business' : currentRole}
            </Badge>
          </div>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />

        {/* Switch account options */}
        {hasRole('host') && currentRole !== 'host' && (
          <DropdownMenuItem onClick={handleSwitchToHost} className="cursor-pointer">
            <Building2 className="mr-2 h-4 w-4" />
            <span>Switch to Business</span>
            <ArrowRightLeft className="ml-auto h-3 w-3 text-muted-foreground" />
          </DropdownMenuItem>
        )}
        {hasRole('user') && currentRole !== 'user' && (
          <DropdownMenuItem onClick={handleSwitchToUser} className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>Switch to Personal</span>
            <ArrowRightLeft className="ml-auto h-3 w-3 text-muted-foreground" />
          </DropdownMenuItem>
        )}
        {(hasRole('host') || hasRole('admin')) && <DropdownMenuSeparator />}
        
        <DropdownMenuItem asChild>
          <Link to="/profile" className="flex items-center cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        
        <DropdownMenuItem asChild>
          <Link to="/settings" className="flex items-center cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link to="/event-history" className="flex items-center cursor-pointer">
            <History className="mr-2 h-4 w-4" />
            <span>Event History</span>
          </Link>
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}