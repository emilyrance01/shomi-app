import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BusinessApplicationRequest {
  applicationId: string;
  organizationName: string;
  contactPerson: string;
  businessEmail: string;
  businessPhone?: string;
  businessAddress?: string;
  businessType?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace('Bearer ', '');
    const { data, error: authError } = await supabase.auth.getClaims(token);
    if (authError || !data?.claims) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const applicationData: BusinessApplicationRequest = await req.json();

    console.log(`Sending business application notification for ${applicationData.organizationName}`);

    const origin = req.headers.get('origin') || 'https://app.shomi.com';
    const approveUrl = `${origin}/admin/applications?action=approve&id=${applicationData.applicationId}`;
    const rejectUrl = `${origin}/admin/applications?action=reject&id=${applicationData.applicationId}`;
    const viewUrl = `${origin}/admin/applications?view=${applicationData.applicationId}`;
    
    const adminEmailHtml = `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; line-height: 1.6;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px; font-weight: bold;">New Host Application</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Review and approve business application</p>
        </div>
        
        <div style="padding: 40px 20px; background: #f8f9fa;">
          <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">New Host Application Received</h2>
            
            <div style="background: #f1f3f4; padding: 20px; border-radius: 6px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0; font-size: 18px;">Application Details:</h3>
              <p style="margin: 5px 0; color: #666;"><strong>Organization:</strong> ${applicationData.organizationName}</p>
              <p style="margin: 5px 0; color: #666;"><strong>Contact Person:</strong> ${applicationData.contactPerson}</p>
              <p style="margin: 5px 0; color: #666;"><strong>Email:</strong> ${applicationData.businessEmail}</p>
              ${applicationData.businessPhone ? `<p style="margin: 5px 0; color: #666;"><strong>Phone:</strong> ${applicationData.businessPhone}</p>` : ''}
              ${applicationData.businessAddress ? `<p style="margin: 5px 0; color: #666;"><strong>Address:</strong> ${applicationData.businessAddress}</p>` : ''}
              ${applicationData.businessType ? `<p style="margin: 5px 0; color: #666;"><strong>Business Type:</strong> ${applicationData.businessType}</p>` : ''}
              <p style="margin: 5px 0; color: #666;"><strong>Application ID:</strong> ${applicationData.applicationId}</p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${approveUrl}" style="background: #22c55e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block; margin: 0 5px;">✓ Approve</a>
              <a href="${rejectUrl}" style="background: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block; margin: 0 5px;">✗ Reject</a>
            </div>
            
            <div style="text-align: center; margin: 20px 0;">
              <a href="${viewUrl}" style="background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">View Full Application</a>
            </div>
          </div>
        </div>
      </div>
    `;

    const adminEmailResponse = await resend.emails.send({
      from: "Shomi Admin <noreply@shomi.com>",
      to: ["ask@shomievents.com"],
      subject: `New Host Application: ${applicationData.organizationName}`,
      html: adminEmailHtml,
    });

    const applicantEmailHtml = `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; line-height: 1.6;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px; font-weight: bold;">Application Received!</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Thank you for applying to host on Shomi</p>
        </div>
        
        <div style="padding: 40px 20px; background: #f8f9fa;">
          <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">Hi ${applicationData.contactPerson}!</h2>
            <p style="color: #666; font-size: 16px;">
              Thank you for submitting your host application for <strong>${applicationData.organizationName}</strong>. 
              Our team will review it within 2-3 business days.
            </p>
            <div style="background: #e7f3ff; border: 1px solid #b3d9ff; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="margin: 0; color: #0066cc; font-size: 14px;">
                <strong>Application Reference:</strong> ${applicationData.applicationId}
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    const applicantEmailResponse = await resend.emails.send({
      from: "Shomi <noreply@shomi.com>",
      to: [applicationData.businessEmail],
      subject: "Host Application Received - Shomi",
      html: applicantEmailHtml,
    });

    console.log("Business application emails sent successfully:", { adminEmailResponse, applicantEmailResponse });

    return new Response(JSON.stringify({ 
      adminEmail: adminEmailResponse, 
      applicantEmail: applicantEmailResponse 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending business application emails:", error);
    return new Response(
      JSON.stringify({ error: 'Failed to send notification emails' }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
