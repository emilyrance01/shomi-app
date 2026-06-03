import { useState, useEffect, createContext, useContext } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AdminAuthContextType {
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST to avoid missing events and deadlocks
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Admin auth state change:', event, 'User:', session?.user?.email);
      
      if (!session?.user) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      // Defer Supabase calls to avoid deadlocks inside the callback
      setTimeout(async () => {
        try {
          const { data } = await supabase.rpc('is_admin', { _user_id: session.user.id });
          console.log('Admin check result:', data, 'for user:', session.user.email);
          console.log('Setting isAuthenticated to:', !!data);
          setIsAuthenticated(!!data);
        } catch (error) {
          console.error('Admin role check failed:', error);
          setIsAuthenticated(false);
        } finally {
          setLoading(false);
        }
      }, 0);
    });

    // THEN check for existing session
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }
        // Defer the admin check similarly
        setTimeout(async () => {
          try {
            const { data } = await supabase.rpc('is_admin', { _user_id: session.user.id });
            setIsAuthenticated(!!data);
          } catch (error) {
            console.error('Admin auth check failed:', error);
            setIsAuthenticated(false);
          } finally {
            setLoading(false);
          }
        }, 0);
      } catch (error) {
        console.error('Admin auth check failed:', error);
        setIsAuthenticated(false);
        setLoading(false);
      }
    })();

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      console.log('Starting admin login for:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('Sign in result:', { user: data.user?.email, error: error?.message });

      if (error) throw error;

      if (data.user) {
        console.log('User signed in, checking admin status...');
        
        // Check if user is actually an admin
        const { data: adminCheck, error: adminError } = await supabase.rpc('is_admin', { 
          _user_id: data.user.id 
        });
        
        console.log('Login admin check:', { adminCheck, adminError, userId: data.user.id });
        
        if (adminError) {
          console.error('Admin check error:', adminError);
          return { success: false, error: 'Failed to verify admin privileges.' };
        }
        
        if (adminCheck) {
          console.log('Admin check passed, login successful');
          return { success: true };
        } else {
          console.log('Admin check failed, signing out user');
          await supabase.auth.signOut();
          return { success: false, error: 'Access denied. Admin privileges required.' };
        }
      }

      return { success: false, error: 'Login failed' };
    } catch (error: any) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
  };

  return (
    <AdminAuthContext.Provider value={{
      isAuthenticated,
      loading,
      login,
      logout,
    }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};