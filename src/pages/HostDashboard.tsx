import { useEffect, useState } from "react";
import { useNavigate, Routes, Route, useLocation } from "react-router-dom";
import { useHostAuth } from "@/hooks/useHostAuth";
import { HostSidebar } from "@/components/host/HostSidebar";
import { HostOverview } from "@/components/host/HostOverview";
import { OnboardingFlow } from "@/components/host/OnboardingFlow";
import { BusinessProfile } from "@/components/host/BusinessProfile";
import { EventBuilder } from "@/components/host/EventBuilder";
import { AnalyticsDashboard } from "@/components/host/AnalyticsDashboard";
import { HostMessages } from "@/components/host/HostMessages";
import HostVenues from "./HostVenues";
import { SidebarProvider } from "@/components/ui/sidebar";
import { HostBottomNavigation, useHostNavigation } from "@/components/host/HostBottomNavigation";

export default function HostDashboard() {
  const { user, host, loading } = useHostAuth();
  const { showBottomNav } = useHostNavigation();
  const navigate = useNavigate();
  const location = useLocation();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/host/auth");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Show onboarding flow if profile is incomplete
  if (showOnboarding) {
    return (
      <OnboardingFlow 
        host={host} 
        onComplete={() => {
          setShowOnboarding(false);
          window.location.reload(); // Refresh to get updated host data
        }} 
      />
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        {/* Desktop Sidebar - hidden on mobile */}
        <div className="hidden md:block">
          <HostSidebar />
        </div>
        <main className="flex-1 overflow-auto pb-16 md:pb-0">{/* Add bottom padding on mobile for nav */}
          <Routes>
            <Route path="/" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <HostOverview host={host} />
              </div>
            } />
            <Route path="/profile" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <BusinessProfile host={host} />
              </div>
            } />
            <Route path="/venues" element={<HostVenues />} />
            <Route path="/messages" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <HostMessages />
              </div>
            } />
            <Route path="/events" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <EventBuilder host={host} onComplete={(eventId) => navigate(`/host/dashboard/events/${eventId}`)} />
              </div>
            } />
            <Route path="/events/new" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <EventBuilder host={host} onComplete={(eventId) => navigate(`/host/dashboard/events/${eventId}`)} />
              </div>
            } />
            <Route path="/analytics" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <AnalyticsDashboard host={host} />
              </div>
            } />
            <Route path="/revenue" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <AnalyticsDashboard host={host} />
              </div>
            } />
            <Route path="/attendees" element={
              <div className="container max-w-7xl mx-auto px-4 py-8">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-4">Attendee Management</h2>
                  <p className="text-muted-foreground">Manage event registrations and check-ins</p>
                </div>
              </div>
            } />
          </Routes>
        </main>

        {/* Mobile Bottom Navigation */}
        <HostBottomNavigation showBottomNav={showBottomNav} />
      </div>
    </SidebarProvider>
  );
}