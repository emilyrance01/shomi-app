import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface WelcomeEmailRequest {
  email: string;
  displayName: string;
  accountType: 'personal' | 'business';
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, displayName, accountType }: WelcomeEmailRequest = await req.json();

    const isPersonal = accountType === 'personal';
    
    const emailResponse = await resend.emails.send({
      from: "Shomi Events <welcome@shomievents.com>",
      to: [email],
      subject: `Welcome to Shomi, ${displayName}! 🎉`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to Shomi Events</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Welcome to Shomi! 🎉</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">Your gateway to amazing events starts here</p>
            </div>
            
            <!-- Content -->
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a202c; margin: 0 0 20px 0; font-size: 24px; font-weight: 600;">Hi ${displayName}! 👋</h2>
              
              <p style="color: #4a5568; margin: 0 0 20px 0; font-size: 16px; line-height: 1.6;">
                ${isPersonal 
                  ? "We're thrilled to have you join our community of event enthusiasts! Get ready to discover amazing events happening around you."
                  : "Welcome to the Shomi host community! We're excited to help you connect with your audience and create memorable experiences."
                }
              </p>
              
              <div style="background-color: #f7fafc; border-radius: 8px; padding: 24px; margin: 30px 0;">
                <h3 style="color: #2d3748; margin: 0 0 16px 0; font-size: 18px; font-weight: 600;">
                  ${isPersonal ? "What's next? 🚀" : "Getting started as a host 🎯"}
                </h3>
                <ul style="color: #4a5568; margin: 0; padding-left: 20px; line-height: 1.8;">
                  ${isPersonal 
                    ? `
                      <li>Explore events happening in your area</li>
                      <li>Connect with friends and discover what they're attending</li>
                      <li>Get personalized recommendations based on your interests</li>
                      <li>Join groups and create memorable experiences together</li>
                    `
                    : `
                      <li>Complete your business verification process</li>
                      <li>Set up your venue profile and showcase your space</li>
                      <li>Create your first event and start reaching your audience</li>
                      <li>Track analytics and grow your community</li>
                    `
                  }
                </ul>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovableproject.com') || 'https://shomievents.com'}/dashboard" 
                   style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                  ${isPersonal ? 'Start Exploring Events' : 'Go to Host Dashboard'}
                </a>
              </div>
              
              <p style="color: #718096; margin: 30px 0 0 0; font-size: 14px; line-height: 1.6;">
                Need help getting started? Our support team is here to help! Just reply to this email and we'll get back to you quickly.
              </p>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #f7fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="color: #718096; margin: 0; font-size: 14px;">
                Follow us on social media for the latest updates and events!
              </p>
              <div style="margin-top: 16px;">
                <a href="#" style="color: #667eea; text-decoration: none; margin: 0 8px; font-size: 14px;">Instagram</a>
                <a href="#" style="color: #667eea; text-decoration: none; margin: 0 8px; font-size: 14px;">Twitter</a>
                <a href="#" style="color: #667eea; text-decoration: none; margin: 0 8px; font-size: 14px;">Facebook</a>
              </div>
              <p style="color: #a0aec0; margin: 20px 0 0 0; font-size: 12px;">
                © 2024 Shomi Events. All rights reserved.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Welcome email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-welcome-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);