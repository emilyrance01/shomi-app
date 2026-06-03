import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VerificationEmailRequest {
  email: string;
  organizationName: string;
  contactPerson: string;
  tempPassword?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication - this is called by admin-user-management which uses service role
    // Accept both service role and authenticated user tokens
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

    const { email, organizationName, contactPerson, tempPassword }: VerificationEmailRequest = await req.json();

    console.log(`Sending business verification email to ${email} for ${organizationName}`);

    const loginUrl = `${req.headers.get('origin') || 'https://app.shomi.com'}/auth`;
    
    const emailHtml = `
      <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; line-height: 1.6;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center; color: white;">
          <h1 style="margin: 0; font-size: 28px; font-weight: bold;">Welcome to Shomi!</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your business account has been approved</p>
        </div>
        
        <div style="padding: 40px 20px; background: #f8f9fa;">
          <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-top: 0;">Congratulations, ${contactPerson}!</h2>
            
            <p style="color: #666; font-size: 16px;">
              Your business account for <strong>${organizationName}</strong> has been approved! 
              You can now start hosting events on our platform.
            </p>
            
            <div style="background: #f1f3f4; padding: 20px; border-radius: 6px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0; font-size: 18px;">Account Details:</h3>
              <p style="margin: 5px 0; color: #666;"><strong>Email:</strong> ${email}</p>
              <p style="margin: 5px 0; color: #666;"><strong>Organization:</strong> ${organizationName}</p>
              ${tempPassword ? `<p style="margin: 5px 0; color: #666;"><strong>Temporary Password:</strong> Please use the password reset link below to set your password securely.</p>` : ''}
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${loginUrl}" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; 
                        padding: 15px 30px; 
                        text-decoration: none; 
                        border-radius: 6px; 
                        font-weight: bold; 
                        font-size: 16px; 
                        display: inline-block;">
                Access Your Account
              </a>
            </div>
            
            <div style="border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
              <h3 style="color: #333; font-size: 18px;">What's Next?</h3>
              <ul style="color: #666; padding-left: 20px;">
                <li>Complete your business profile setup</li>
                <li>Add your venues and event spaces</li>
                <li>Create and publish your first event</li>
              </ul>
            </div>
            
            ${tempPassword ? `
            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>Security Note:</strong> Please use the "Forgot Password" option on the login page to set a secure password for your account.
              </p>
            </div>
            ` : ''}
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 20px; text-align: center; font-size: 14px;">
          <p style="margin: 0;">© 2024 Shomi. All rights reserved.</p>
        </div>
      </div>
    `;

    const emailResponse = await resend.emails.send({
      from: "Shomi <noreply@shomi.com>",
      to: [email],
      subject: `Welcome to Shomi! Your business account is ready`,
      html: emailHtml,
    });

    console.log("Business verification email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending business verification email:", error);
    return new Response(
      JSON.stringify({ error: 'Failed to send verification email' }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
