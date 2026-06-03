import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const KLAVIYO_API_KEY = Deno.env.get("KLAVIYO_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AuthEmailData {
  user: {
    email: string;
    user_metadata?: {
      display_name?: string;
    };
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    site_url: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  console.log("Klaviyo auth email webhook triggered");

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      throw new Error("Method not allowed");
    }

    const payload = await req.text();
    const headers = Object.fromEntries(req.headers);
    
    // Parse webhook data
    let webhookData: AuthEmailData;
    try {
      webhookData = JSON.parse(payload) as AuthEmailData;
    } catch (e) {
      console.error("Failed to parse webhook payload:", e);
      throw new Error("Invalid JSON payload");
    }

    const { user, email_data } = webhookData;
    console.log("Processing auth email for:", user.email, "Action:", email_data.email_action_type);

    if (!KLAVIYO_API_KEY) {
      throw new Error("Klaviyo API key not configured");
    }

    // Determine email content based on action type
    let subject: string;
    let emailContent: string;
    const magicLink = `${email_data.site_url}/auth/callback?token_hash=${email_data.token_hash}&type=${email_data.email_action_type}&redirect_to=${encodeURIComponent(email_data.redirect_to)}`;

    switch (email_data.email_action_type) {
      case "signup":
        subject = "Welcome! Confirm your email";
        emailContent = `
          <h1>Welcome to ShomiEvents!</h1>
          <p>Thanks for signing up! Please click the link below to confirm your email address:</p>
          <p><a href="${magicLink}" style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Confirm Email</a></p>
          <p>Or copy and paste this link: ${magicLink}</p>
        `;
        break;
      case "magiclink":
        subject = "Your login link";
        emailContent = `
          <h1>Login to ShomiEvents</h1>
          <p>Click the link below to login:</p>
          <p><a href="${magicLink}" style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Login</a></p>
          <p>Or copy and paste this link: ${magicLink}</p>
        `;
        break;
      case "recovery":
        subject = "Reset your password";
        emailContent = `
          <h1>Reset Your Password</h1>
          <p>Click the link below to reset your password:</p>
          <p><a href="${magicLink}" style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Reset Password</a></p>
          <p>Or copy and paste this link: ${magicLink}</p>
        `;
        break;
      default:
        subject = "Authentication required";
        emailContent = `
          <h1>Authentication Link</h1>
          <p>Click the link below to continue:</p>
          <p><a href="${magicLink}" style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Continue</a></p>
        `;
    }

    // Send email via Klaviyo
    const klaviyoResponse = await fetch("https://a.klaviyo.com/api/events/", {
      method: "POST",
      headers: {
        "Authorization": `Klaviyo-API-Key ${KLAVIYO_API_KEY}`,
        "Content-Type": "application/json",
        "revision": "2024-10-15"
      },
      body: JSON.stringify({
        data: {
          type: "event",
          attributes: {
            profile: {
              email: user.email,
              first_name: user.user_metadata?.display_name || "User"
            },
            metric: {
              name: "Authentication Email"
            },
            properties: {
              subject: subject,
              email_content: emailContent,
              action_type: email_data.email_action_type,
              magic_link: magicLink
            }
          }
        }
      })
    });

    if (!klaviyoResponse.ok) {
      const errorText = await klaviyoResponse.text();
      console.error("Klaviyo API error:", errorText);
      throw new Error(`Klaviyo API error: ${klaviyoResponse.status}`);
    }

    console.log("Successfully sent auth email via Klaviyo for:", user.email);

    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );

  } catch (error: any) {
    console.error("Error in Klaviyo auth email function:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  }
};

serve(handler);