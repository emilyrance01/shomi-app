import { User, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';

export function RoleToggle() {
  const { currentRole, userRoles, switchRole, hasRole } = useUnifiedAuth();
  const navigate = useNavigate();

  // Don't show toggle if user only has one role
  if (userRoles.length <= 1) return null;

  const handleToggle = () => {
    if (currentRole === 'user') {
      switchRole('host');
      navigate('/host/dashboard');
    } else {
      switchRole('user');
      navigate('/dashboard');
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleToggle}
      className="h-9 px-3 gap-2 hover:bg-primary/10"
    >
      {currentRole === 'user' ? (
        <>
          <Building2 className="h-4 w-4" />
          <span className="text-sm">Switch to Host</span>
        </>
      ) : (
        <>
          <User className="h-4 w-4" />
          <span className="text-sm">Switch to User</span>
        </>
      )}
    </Button>
  );
}