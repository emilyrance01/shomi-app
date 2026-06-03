import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { Resend } from 'npm:resend@2.0.0'

const resend = new Resend(Deno.env.get('RESEND_API_KEY'))

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface HostApplicationData {
  organisation_name: string
  contact_person: string
  business_email: string
  business_phone?: string
  business_address?: string
  business_type: string
  description?: string
  website_url?: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data, error: authError } = await supabase.auth.getClaims(token)
    if (authError || !data?.claims) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      )
    }

    const applicationData: HostApplicationData = await req.json()

    const emailHTML = `
      <h1>New Host Application Received</h1>
      <p>A new business has applied to become a host on Shomi Events.</p>
      
      <h2>Application Details:</h2>
      <ul>
        <li><strong>Organization Name:</strong> ${applicationData.organisation_name}</li>
        <li><strong>Contact Person:</strong> ${applicationData.contact_person}</li>
        <li><strong>Business Email:</strong> ${applicationData.business_email}</li>
        <li><strong>Business Phone:</strong> ${applicationData.business_phone || 'Not provided'}</li>
        <li><strong>Business Address:</strong> ${applicationData.business_address || 'Not provided'}</li>
        <li><strong>Business Type:</strong> ${applicationData.business_type}</li>
        <li><strong>Description:</strong> ${applicationData.description || 'Not provided'}</li>
        <li><strong>Website URL:</strong> ${applicationData.website_url || 'Not provided'}</li>
      </ul>
      
      <p>Please review this application in your admin panel.</p>
    `

    const emailResponse = await resend.emails.send({
      from: 'Shomi Events <noreply@shomievents.com>',
      to: ['ask@shomievents.com'],
      subject: `New Host Application: ${applicationData.organisation_name}`,
      html: emailHTML,
    })

    console.log('Host application email sent successfully:', emailResponse)

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    })
  } catch (error: any) {
    console.error('Error sending host application email:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to send application email' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    )
  }
})
