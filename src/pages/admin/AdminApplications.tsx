import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CheckCircle, XCircle, Clock, Eye } from 'lucide-react';

interface HostApplication {
  id: string;
  organisation_name: string;
  business_email: string;
  business_phone?: string;
  business_address?: string;
  business_type?: string;
  description?: string;
  contact_person: string;
  application_status: string;
  created_at: string;
  submitted_at: string;
  application_notes?: string;
  reviewed_at?: string;
  reviewed_by?: string;
  submitted_by?: string | null;
}

export const AdminApplications = () => {
  const [applications, setApplications] = useState<HostApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState<HostApplication | null>(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('host_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (application: HostApplication) => {
    try {
      const { data, error } = await supabase.functions.invoke('admin-user-management', {
        body: {
          action: 'approve_host_application',
          applicationId: application.id,
        },
      });

      if (error) throw error as any;
      if ((data as any)?.error) throw new Error((data as any).error);

      toast.success('Application approved and host verified');
      fetchApplications();
      setSelectedApplication(null);
    } catch (error) {
      console.error('Error approving application:', error);
      toast.error('Failed to approve application');
    }
  };

  const handleReject = async (application: HostApplication, notes: string = '') => {
    try {
      const { error } = await supabase
        .from('host_applications')
        .update({ 
          application_status: 'rejected',
          application_notes: notes 
        })
        .eq('id', application.id);

      if (error) throw error;

      toast.success('Application rejected');
      fetchApplications();
      setSelectedApplication(null);
    } catch (error) {
      console.error('Error rejecting application:', error);
      toast.error('Failed to reject application');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-orange-600"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge variant="outline" className="text-green-600"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="text-red-600"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading applications...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Business Applications</h1>
        <p className="text-muted-foreground">
          Review and manage host account applications
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {applications.map((application) => (
            <Card key={application.id} className="cursor-pointer hover:bg-accent/50" onClick={() => setSelectedApplication(application)}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{application.organisation_name}</CardTitle>
                    <CardDescription>{application.business_type}</CardDescription>
                  </div>
                  {getStatusBadge(application.application_status)}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Contact:</span> {application.contact_person}</p>
                  <p><span className="font-medium">Email:</span> {application.business_email}</p>
                  <p><span className="font-medium">Applied:</span> {new Date(application.created_at).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>
          ))}

          {applications.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No applications found</p>
              </CardContent>
            </Card>
          )}
        </div>

        {selectedApplication && (
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Application Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Business Information</h4>
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedApplication.organisation_name}</p>
                    <p><span className="font-medium">Type:</span> {selectedApplication.business_type}</p>
                    <p><span className="font-medium">Email:</span> {selectedApplication.business_email}</p>
                    <p><span className="font-medium">Phone:</span> {selectedApplication.business_phone}</p>
                    <p><span className="font-medium">Address:</span> {selectedApplication.business_address}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold">Contact Person</h4>
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedApplication.contact_person}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold">Description</h4>
                  <p className="text-sm">{selectedApplication.description}</p>
                </div>

                {selectedApplication.application_status === 'pending' && (
                  <div className="flex gap-2 pt-4">
                    <Button 
                      onClick={() => handleApprove(selectedApplication)}
                      className="flex-1"
                      size="sm"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button 
                      onClick={() => handleReject(selectedApplication)}
                      variant="outline"
                      className="flex-1"
                      size="sm"
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}

                {selectedApplication.application_status === 'approved' && (
                  <div className="flex gap-2 pt-4">
                    <Button 
                      onClick={() => handleApprove(selectedApplication)}
                      className="flex-1"
                      size="sm"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve Host Account
                    </Button>
                  </div>
                )}

                {selectedApplication.application_notes && (
                  <div className="space-y-2">
                    <h4 className="font-semibold">Admin Notes</h4>
                    <p className="text-sm">{selectedApplication.application_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};