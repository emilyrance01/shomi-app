import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { UnifiedAuthProvider } from "@/hooks/useUnifiedAuth";
import { AdminAuthProvider, useAdminAuth } from "@/hooks/useAdminAuth";
import { SmartBottomNavigation } from "@/components/SmartNavigation";
import { NotificationDropdown } from "@/components/NotificationDropdown";
import useAccountRedirect from "@/hooks/useAccountRedirect";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import HowItWorks from "./pages/HowItWorks";
import Blog from "./pages/Blog";
import Auth from "./pages/Auth";
import HostAuth from "./pages/HostAuth";
import HostDashboard from "./pages/HostDashboard";
import BusinessVerification from "./pages/BusinessVerification";
import { AdminLogin } from "./pages/admin/AdminLogin";
import VerifyEmail from "./pages/VerifyEmail";

import Messages from "./pages/Messages";
import Search from "./pages/Search";
import UserProfile from "./pages/UserProfile";
import CreateEvent from "./pages/CreateEvent";
import BusinessCreate from "./pages/BusinessCreate";
import VenueProfile from "./pages/VenueProfile";
import HostVenuePosts from "./pages/HostVenuePosts";
import Event from "./pages/Event";
import EventInvite from "./pages/EventInvite";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/Dashboard";
import ImportEventSingle from "./pages/ImportEventSingle";
import Settings from "./pages/Settings";
import Subscription from "./pages/Subscription";
import Preferences from "./pages/Preferences";
import EventHistory from "./pages/EventHistory";
import Notifications from "./pages/Notifications";
import Calendar from "./pages/Calendar";
import ResetPassword from "./pages/ResetPassword";
import Onboarding from "./pages/Onboarding";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import PublicUserProfile from "./pages/PublicUserProfile";
import Unsubscribe from "./pages/Unsubscribe";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <UnifiedAuthProvider>
        <AdminAuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AuthRoutes />
            </BrowserRouter>
          </TooltipProvider>
        </AdminAuthProvider>
      </UnifiedAuthProvider>
    </AuthProvider>
  </QueryClientProvider>
);

const AuthRoutes = () => {
  const { user, loading } = useAuth();
  const { isAuthenticated: isAdmin, loading: adminLoading } = useAdminAuth();
  
  // Use account redirect hook to automatically route users
  console.log('About to call useAccountRedirect');
  useAccountRedirect();
  console.log('useAccountRedirect called successfully');
  
  console.log("AuthRoutes - loading:", loading, "user:", user);

  if (loading || adminLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <img 
          src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png" 
          alt="Shomi" 
          className="h-12 mx-auto mb-4"
        />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>;
  }

  console.log("Rendering routes - user:", !!user);

  const isAuthPage = PAGES_WITHOUT_NAV.includes(location.pathname) || location.pathname.startsWith('/admin') || location.pathname.startsWith('/host') || location.pathname.startsWith('/invite');
  const hasNav = user && !isAuthPage;

  return (
    <div className="min-h-[100dvh] flex flex-col w-full overflow-x-hidden">
      <GlobalNotificationBell />
      <div className={cn("flex-1 w-full overflow-x-hidden", hasNav ? 'pb-[calc(4rem+env(safe-area-inset-bottom,0px))]' : '')} style={hasNav ? { paddingTop: 'env(safe-area-inset-top, 0px)' } : undefined}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
          <Route path="/profile/:userId" element={<PublicUserProfile />} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} />
          <Route path="/preferences" element={<ProtectedRoute><Preferences /></ProtectedRoute>} />
          <Route path="/event-history" element={<ProtectedRoute><EventHistory /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/create-event" element={<ProtectedRoute><CreateEvent /></ProtectedRoute>} />
          <Route path="/import-event" element={<ProtectedRoute><ImportEventSingle /></ProtectedRoute>} />
          <Route path="/event/:eventId" element={<Event />} />
          <Route path="/invite/:token" element={<EventInvite />} />
          <Route path="/venue/:venueId" element={<VenueProfile />} />
          <Route path="/host/auth" element={<HostAuth />} />
          <Route path="/host/dashboard" element={<HostDashboard />} />
          <Route path="/host/dashboard/*" element={<HostDashboard />} />
          <Route path="/host/venues/:venueId/posts" element={<HostVenuePosts />} />
          <Route path="/business/create" element={<BusinessCreate />} />
          <Route path="/business/verify" element={<BusinessVerification />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminLayout />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <GlobalBottomNav />
    </div>
  );
};

const PAGES_WITHOUT_NAV = ['/', '/auth', '/host/auth', '/verify-email', '/reset-password', '/onboarding', '/terms', '/privacy', '/how-it-works', '/blog', '/business/create', '/business/verify', '/admin/login', '/unsubscribe'];

const GlobalNotificationBell = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isHiddenPage = PAGES_WITHOUT_NAV.includes(location.pathname) || location.pathname.startsWith('/admin') || location.pathname.startsWith('/host');
  
  if (!user || isHiddenPage) return null;

  return null;
};

const GlobalBottomNav = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isHiddenPage = PAGES_WITHOUT_NAV.includes(location.pathname) || location.pathname.startsWith('/admin') || location.pathname.startsWith('/host');
  
  if (!user || isHiddenPage) return null;

  return <SmartBottomNavigation />;
};

export default App;
