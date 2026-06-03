import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.51.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface UserManagementRequest {
  action: 'delete_user' | 'set_temp_password' | 'approve_host_application' | 'delete_all_except_email' | 'set_account_type';
  userId?: string;
  tempPassword?: string;
  applicationId?: string;
  keepEmail?: string;
  targetUserId?: string;
  accountType?: 'user' | 'host' | 'admin';
  adminRole?: 'admin' | 'super_admin';
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the auth token to verify admin status
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Create Supabase client with service role key for admin operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify the requesting user is an admin using the anon key client
    const anonSupabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    );

    const { data: { user }, error: userError } = await anonSupabase.auth.getUser();
    if (userError || !user) {
      console.error('Auth error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    // Check if user is admin
    const { data: isAdminResult, error: adminError } = await anonSupabase.rpc('is_admin', { _user_id: user.id });
    if (adminError || !isAdminResult) {
      console.error('Admin check error:', adminError);
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

    const { action, userId, tempPassword, applicationId, keepEmail, targetUserId, accountType, adminRole }: UserManagementRequest = await req.json();

    console.log(`Admin ${user.id} performing action: ${action} on user: ${userId}`);

    if (action === 'delete_user') {
      if (!userId) {
        return new Response(
          JSON.stringify({ error: 'Missing userId' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Soft delete user (safer and supported on all plans)
      const { error: deleteError } = await supabase.auth.admin.deleteUser(userId, {
        shouldSoftDelete: true,
      } as any);
      
      if (deleteError) {
        console.error('Error deleting user:', deleteError);
        return new Response(
          JSON.stringify({ error: deleteError.message || 'Failed to delete user' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      console.log(`User ${userId} successfully deleted by admin ${user.id}`);
      
      return new Response(
        JSON.stringify({ success: true, message: 'User deleted successfully' }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );

    } else if (action === 'delete_all_except_email') {
      if (!keepEmail || !keepEmail.trim()) {
        return new Response(
          JSON.stringify({ error: 'Missing keepEmail' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }
      const keep = keepEmail.trim().toLowerCase();
      let page = 1;
      const perPage = 200;
      let totalChecked = 0;
      let deleted = 0;
      let failed = 0;
      const toDeleteIds: string[] = [];
      try {
        while (page <= 50) {
          const { data: usersPage, error: listErr } = await supabase.auth.admin.listUsers({ page, perPage });
          if (listErr) {
            console.error('listUsers error:', listErr);
            break;
          }
          const usersArr = usersPage?.users || [];
          totalChecked += usersArr.length;
          for (const u of usersArr as any[]) {
            const em = (u.email || '').toLowerCase();
            if (em && em !== keep) {
              toDeleteIds.push(u.id);
            }
          }
          if (!usersPage || usersArr.length < perPage) break;
          page++;
        }
        for (const id of toDeleteIds) {
          const { error: delErr } = await supabase.auth.admin.deleteUser(id, { shouldSoftDelete: true } as any);
          if (delErr) { failed++; console.warn('Failed to delete user', id, delErr); } else { deleted++; }
        }
        // Clean up profiles for removed users to keep admin UI consistent
        const { error: profilesErr } = await supabase
          .from('profiles')
          .delete()
          .neq('email', keepEmail);
        if (profilesErr) {
          console.warn('Profiles cleanup error:', profilesErr);
        }
        return new Response(
          JSON.stringify({ success: true, checked: totalChecked, toDelete: toDeleteIds.length, deleted, failed }),
          { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      } catch (e) {
        console.error('Batch delete error:', e);
        return new Response(
          JSON.stringify({ error: 'Batch delete failed' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

    } else if (action === 'set_temp_password') {
      if (!tempPassword || tempPassword.length < 6) {
        return new Response(
          JSON.stringify({ error: 'Temporary password must be at least 6 characters' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Update user password
      const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
        password: tempPassword
      });
      
      if (updateError) {
        console.error('Error setting temp password:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to set temporary password' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      console.log(`Temporary password set for user ${userId} by admin ${user.id}`);
      
      return new Response(
        JSON.stringify({ success: true, message: 'Temporary password set successfully' }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );

    } else if (action === 'set_account_type') {
      if (!targetUserId || !accountType) {
        return new Response(
          JSON.stringify({ error: 'Missing targetUserId or accountType' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Normalize role
      const role = adminRole || 'admin';

      // Get basic profile info for fallback values
      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('user_id, display_name, email')
        .eq('user_id', targetUserId)
        .maybeSingle();
      if (profileErr) {
        console.warn('Profile lookup error:', profileErr);
      }

      if (accountType === 'admin') {
        // Upsert admin_users entry
        const { error: upsertErr } = await supabase
          .from('admin_users')
          .upsert({ user_id: targetUserId, role }, { onConflict: 'user_id' });
        if (upsertErr) {
          return new Response(
            JSON.stringify({ error: 'Failed to grant admin role' }),
            { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
          );
        }
      } else {
        // Remove admin role if exists
        const { error: delAdminErr } = await supabase
          .from('admin_users')
          .delete()
          .eq('user_id', targetUserId);
        if (delAdminErr) {
          console.warn('Admin removal warning:', delAdminErr);
        }
      }

      if (accountType === 'host') {
        // Ensure a hosts record exists and set as verified so they can post
        const hostPayload: Record<string, any> = {
          user_id: targetUserId,
          organization_name: profile?.display_name || 'Host Organization',
          contact_person: profile?.display_name || 'Owner',
          business_email: profile?.email || null,
          verification_status: 'verified',
        };

        const { data: existingHost, error: hostLookupErr } = await supabase
          .from('hosts')
          .select('id')
          .eq('user_id', targetUserId)
          .maybeSingle();
        if (hostLookupErr) {
          console.warn('Host lookup error:', hostLookupErr);
        }
        if (existingHost?.id) {
          const { error: updErr } = await supabase
            .from('hosts')
            .update(hostPayload)
            .eq('user_id', targetUserId);
          if (updErr) {
            return new Response(
              JSON.stringify({ error: 'Failed to update host profile' }),
              { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
            );
          }
        } else {
          const { error: insErr } = await supabase
            .from('hosts')
            .insert(hostPayload);
          if (insErr) {
            return new Response(
              JSON.stringify({ error: 'Failed to create host profile' }),
              { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
            );
          }
        }
      } else {
        // If setting to 'user', remove any host privileges by setting pending or deleting
        const { error: delHostErr } = await supabase
          .from('hosts')
          .delete()
          .eq('user_id', targetUserId);
        if (delHostErr) {
          console.warn('Host removal warning:', delHostErr);
        }
      }

      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );

    } else if (action === 'approve_host_application') {
      if (!applicationId) {
        return new Response(
          JSON.stringify({ error: 'Missing applicationId' }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Fetch the application
      const { data: app, error: appError } = await supabase
        .from('host_applications')
        .select('*')
        .eq('id', applicationId)
        .single();

      if (appError || !app) {
        console.error('Application fetch error:', appError);
        return new Response(
          JSON.stringify({ error: 'Application not found' }),
          { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Update application status and review metadata
      const { error: updateAppErr } = await supabase
        .from('host_applications')
        .update({ 
          application_status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id
        })
        .eq('id', applicationId);

      if (updateAppErr) {
        console.error('Error updating application status:', updateAppErr);
        return new Response(
          JSON.stringify({ error: 'Failed to update application status' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      // Ensure we have a user to link the host profile to
      let targetUserId = (app as any).submitted_by as string | null;

      // Fallback: try to match by application email if not linked
      if (!targetUserId && (app as any).business_email) {
        const { data: profileByEmail, error: profileErr } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('email', (app as any).business_email)
          .maybeSingle();

        if (profileErr) {
          console.error('Error looking up profile by email:', profileErr);
        }
        if (profileByEmail?.user_id) {
          targetUserId = profileByEmail.user_id as string;
          // Backfill application with the linked user for future operations
          const { error: linkErr } = await supabase
            .from('host_applications')
            .update({ submitted_by: targetUserId })
            .eq('id', applicationId);
          if (linkErr) {
            console.warn('Failed to backfill submitted_by on host_application:', linkErr);
          }
        }
      }

      if (!targetUserId) {
        const businessEmail = (app as any).business_email as string | null;
        if (!businessEmail) {
          console.warn('Approved application has no email to create/link user');
          return new Response(
            JSON.stringify({ success: true, message: 'Application approved but no submitting user to verify.' }),
            { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
          );
        }

        // Try to create/invite a new auth user for the business email
        let newUserId: string | null = null;
        let tempPassword: string | null = null;
        
        // First try to find if user already exists by searching through all users
        console.log(`Searching for existing user with email: ${businessEmail}`);
        try {
          let page = 1;
          const perPage = 200;
          while (!newUserId && page <= 10) {
            const { data: usersPage, error: listErr } = await supabase.auth.admin.listUsers({ page, perPage });
            if (listErr) {
              console.error('listUsers error:', listErr);
              break;
            }
            const found = usersPage?.users?.find((u: any) => u.email?.toLowerCase() === businessEmail.toLowerCase());
            if (found) {
              newUserId = found.id as string;
              console.log(`Found existing user: ${newUserId}`);
            }
            if (!usersPage || usersPage.users.length < perPage) break;
            page++;
          }
        } catch (e) {
          console.error('Failed searching for existing user by email:', e);
        }

        // If no existing user found, try to invite/create one
        if (!newUserId) {
          console.log(`Creating new user for: ${businessEmail}`);
          
          // Try creating user directly with a temporary password first (more reliable)
          try {
            const randomBytes = new Uint8Array(24);
            crypto.getRandomValues(randomBytes);
            tempPassword = `Tp${Array.from(randomBytes).map(b => b.toString(36)).join('').slice(0, 16)}!A1`;
            const { data: createData, error: createErr } = await supabase.auth.admin.createUser({
              email: businessEmail,
              password: tempPassword,
              email_confirm: true,
              user_metadata: { 
                role: 'host', 
                organisation_name: (app as any).organisation_name,
                email: businessEmail
              }
            });
            
            if (createData?.user?.id) {
              newUserId = createData.user.id as string;
              console.log(`Successfully created user directly: ${newUserId}`);
            } else {
              console.error('Direct user creation failed:', createErr);
              
              // Fallback to invite method
              const { data: inviteData, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
                businessEmail,
                {
                  data: { role: 'host', organisation_name: (app as any).organisation_name }
                } as any
              );

              if (inviteData?.user?.id) {
                newUserId = inviteData.user.id as string;
                tempPassword = null; // No temp password for invites
                console.log(`Successfully created/invited user: ${newUserId}`);
              } else {
                console.error('Invite also failed:', inviteErr);
              }
            }
          } catch (directCreateErr) {
            console.error('Direct user creation exception:', directCreateErr);
          }
        }

        if (!newUserId) {
          console.warn('Could not create or find user for approved application');
          return new Response(
            JSON.stringify({ success: true, message: 'Application approved. Invitation failed; no user created.' }),
            { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
          );
        }

        targetUserId = newUserId;

        // Backfill application with the linked user for future operations
        const { error: linkErr } = await supabase
          .from('host_applications')
          .update({ submitted_by: targetUserId })
          .eq('id', applicationId);
        if (linkErr) {
          console.warn('Failed to backfill submitted_by on host_application:', linkErr);
        }

        // Ensure a profile exists for the new/linked user
        const { data: existingProfile, error: profileLookupErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', targetUserId)
          .maybeSingle();
        if (profileLookupErr) {
          console.warn('Profile lookup error:', profileLookupErr);
        }
        if (!existingProfile) {
          const { error: profileInsertErr } = await supabase
            .from('profiles')
            .insert({
              user_id: targetUserId,
              email: businessEmail,
              display_name: (app as any).organisation_name,
            });
          if (profileInsertErr) {
            console.warn('Profile insert error:', profileInsertErr);
          }
        }
      }

      // Prepare host payload from application
      const hostPayload: Record<string, any> = {
        user_id: targetUserId,
        organization_name: (app as any).organisation_name,
        contact_person: (app as any).contact_person,
        business_email: (app as any).business_email,
        business_phone: (app as any).business_phone,
        business_address: (app as any).business_address,
        business_registration_number: (app as any).business_registration_number,
        business_type: (app as any).business_type,
        description: (app as any).description,
        website_url: (app as any).website_url,
        verification_status: 'verified',
      };

      // Upsert host record (create if missing, update if exists)
      const { data: existingHost, error: existingErr } = await supabase
        .from('hosts')
        .select('id')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (existingErr) {
        console.error('Error checking existing host:', existingErr);
        return new Response(
          JSON.stringify({ error: 'Failed to check existing host' }),
          { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
        );
      }

      if (existingHost?.id) {
        const { error: updErr } = await supabase
          .from('hosts')
          .update(hostPayload)
          .eq('user_id', targetUserId);
        if (updErr) {
          console.error('Error verifying existing host:', updErr);
          return new Response(
            JSON.stringify({ error: 'Failed to verify host' }),
            { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
          );
        }
      } else {
        const { error: insErr } = await supabase
          .from('hosts')
          .insert(hostPayload);
        if (insErr) {
          console.error('Error creating verified host:', insErr);
          return new Response(
            JSON.stringify({ error: 'Failed to create verified host' }),
            { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
          );
        }
      }

      // Send verification email to the business contact
      try {
        const tempPasswordForEmail = tempPassword || null;
        const { error: emailError } = await supabase.functions.invoke('send-business-verification', {
          body: {
            email: businessEmail,
            organizationName: (app as any).organisation_name,
            contactPerson: (app as any).contact_person,
            tempPassword: tempPasswordForEmail
          }
        });
        
        if (emailError) {
          console.warn('Failed to send verification email:', emailError);
        } else {
          console.log('Business verification email sent successfully');
        }
      } catch (emailErr) {
        console.warn('Exception sending verification email:', emailErr);
      }

      console.log(`Application ${applicationId} approved and host verified for user ${targetUserId} by admin ${user.id}`);

      return new Response(
        JSON.stringify({ success: true, message: 'Application approved and host verified' }),
        { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );

    } else {
      return new Response(
        JSON.stringify({ error: 'Invalid action' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
      );
    }

  } catch (error: any) {
    console.error('Error in admin-user-management function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } }
    );
  }
};

serve(handler);