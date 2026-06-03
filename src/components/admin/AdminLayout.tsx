import { Routes, Route, Navigate } from 'react-router-dom';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminEvents } from '@/pages/admin/AdminEvents';
import { AdminApplications } from '@/pages/admin/AdminApplications';
import { AdminUsers } from '@/pages/admin/AdminUsers';
import { AdminNotifications } from '@/pages/admin/AdminNotifications';
import { AdminLogin } from '@/pages/admin/AdminLogin';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Menu } from 'lucide-react';

export const AdminLayout = () => {
  const { isAuthenticated, loading } = useAdminAuth();
  
  console.log('AdminLayout - isAuthenticated:', isAuthenticated, 'loading:', loading);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <img 
            src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" 
            alt="Shomi Admin" 
            className="h-12 mx-auto mb-4"
          />
          <p className="text-muted-foreground">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  console.log('AdminLayout render - isAuthenticated:', isAuthenticated, 'loading:', loading);

  if (!isAuthenticated) {
    console.log('AdminLayout - showing AdminLogin because not authenticated');
    return <AdminLogin />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        {/* Mobile header with trigger */}
        <header className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 bg-background border-b flex items-center px-4">
          <SidebarTrigger className="p-2">
            <Menu className="h-5 w-5" />
          </SidebarTrigger>
          <div className="ml-4">
            <img 
              src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" 
              alt="Shomi Admin" 
              className="h-8"
            />
          </div>
        </header>
        
        <AdminSidebar />
        <main className="flex-1 p-4 md:p-8 pt-16 md:pt-8">
          <Routes>
            <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/dashboard" element={<AdminDashboard />} />
            <Route path="/events" element={<AdminEvents />} />
            <Route path="/users" element={<AdminUsers />} />
            <Route path="/applications" element={<AdminApplications />} />
            <Route path="/notifications" element={<AdminNotifications />} />
          </Routes>
        </main>
      </div>
    </SidebarProvider>
  );
};