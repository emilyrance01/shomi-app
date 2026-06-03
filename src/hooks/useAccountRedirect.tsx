import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const useAccountRedirect = () => {
  console.log('useAccountRedirect hook called');
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user) return;

    // Don't redirect if already on the correct path or certain pages
    const currentPath = location.pathname;
    const skipRedirectPaths = ['/preferences', '/settings', '/profile', '/admin/login', '/host/auth'];
    const allowedPublicPaths = ['/how-it-works', '/blog', '/business/verify', '/business/create'];
    
    // Allow users to stay on public pages without redirecting, but NOT /auth
    if (skipRedirectPaths.some(path => currentPath.startsWith(path)) || 
        allowedPublicPaths.includes(currentPath)) {
      return;
    }

    const checkUserTypeAndRedirect = async () => {
      try {
        console.log('Checking user type for redirect, current path:', currentPath);
        
        // Check if user is an admin
        const { data: isAdmin } = await supabase.rpc('is_admin', { _user_id: user.id });
        console.log('Is admin check result:', isAdmin, 'for user:', user.email);
        
        if (isAdmin) {
          // Admin user - redirect to admin dashboard
          if (!currentPath.startsWith('/admin')) {
            console.log('Redirecting admin to /admin/dashboard');
            navigate('/admin/dashboard', { replace: true });
          }
          return;
        }

        // Check if user is a host
        const { data: hostRecord } = await supabase
          .from('hosts')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        console.log('Host check result:', hostRecord, 'for user:', user.email);

        if (hostRecord) {
          // Host user - redirect to host dashboard
          if (!currentPath.startsWith('/host')) {
            console.log('Redirecting host to /host/dashboard');
            navigate('/host/dashboard', { replace: true });
          }
          return;
        }

        // Regular user - redirect from /auth and home page to dashboard
        if (currentPath === '/auth' || currentPath === '/') {
          navigate('/dashboard', { replace: true });
        }

      } catch (error) {
        console.error('Error checking user type for redirect:', error);
        // Only redirect from /auth on error, not from home page
        if (currentPath === '/auth') {
          navigate('/dashboard', { replace: true });
        }
      }
    };

    // Small delay to ensure auth state is fully settled
    const timeoutId = setTimeout(checkUserTypeAndRedirect, 100);
    
    return () => clearTimeout(timeoutId);
  }, [user, navigate, location.pathname]);
};

export { useAccountRedirect };
export default useAccountRedirect;