import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

type UserRole = 'user' | 'host' | 'admin';

interface UnifiedAuthContextType {
  currentRole: UserRole;
  userRoles: UserRole[];
  switchRole: (role: UserRole) => void;
  hasRole: (role: UserRole) => boolean;
  isLoadingRoles: boolean;
  refreshRoles: () => Promise<void>;
}

const UnifiedAuthContext = createContext<UnifiedAuthContextType | undefined>(undefined);

export function UnifiedAuthProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole>('user');
  const [userRoles, setUserRoles] = useState<UserRole[]>(['user']);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  // Load user roles when user changes
  useEffect(() => {
    if (user) {
      loadUserRoles();
    } else {
      setUserRoles(['user']);
      setCurrentRole('user');
    }
  }, [user]);

  const loadUserRoles = async () => {
    if (!user) return;

    setIsLoadingRoles(true);
    try {
      const [{ data, error }, { data: hostRecord }, { data: isAdmin }] = await Promise.all([
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id),
        supabase
          .from('hosts')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase.rpc('is_admin', { _user_id: user.id }),
      ]);

      if (error) {
        console.error('Error loading user roles:', error);
      }

      const roles = new Set<UserRole>((data?.map((r) => r.role as UserRole) || ['user']));

      if (hostRecord) {
        roles.add('host');
      }

      if (isAdmin) {
        roles.add('admin');
      }

      const resolvedRoles = Array.from(roles);
      setUserRoles(resolvedRoles);

      const savedRole = localStorage.getItem(`currentRole_${user.id}`) as UserRole | null;
      if (savedRole && resolvedRoles.includes(savedRole)) {
        setCurrentRole(savedRole);
      } else if (!resolvedRoles.includes(currentRole)) {
        setCurrentRole(hostRecord ? 'host' : resolvedRoles[0]);
      }
    } catch (error) {
      console.error('Error loading user roles:', error);
      setUserRoles(['user']);
      setCurrentRole('user');
    } finally {
      setIsLoadingRoles(false);
    }
  };

  const refreshRoles = async () => {
    await loadUserRoles();
  };

  const switchRole = (role: UserRole) => {
    if (userRoles.includes(role)) {
      setCurrentRole(role);
      if (user) {
        localStorage.setItem(`currentRole_${user.id}`, role);
      }
    }
  };

  const hasRole = (role: UserRole) => {
    return userRoles.includes(role);
  };

  return (
    <UnifiedAuthContext.Provider
      value={{
        currentRole,
        userRoles,
        switchRole,
        hasRole,
        isLoadingRoles,
        refreshRoles,
      }}
    >
      {children}
    </UnifiedAuthContext.Provider>
  );
}

export function useUnifiedAuth() {
  const context = useContext(UnifiedAuthContext);
  if (context === undefined) {
    throw new Error('useUnifiedAuth must be used within a UnifiedAuthProvider');
  }
  return context;
}