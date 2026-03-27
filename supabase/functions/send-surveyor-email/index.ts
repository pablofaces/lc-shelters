// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

interface SurveyorInvitation {
  invitation_id: string
  surveyor_email: string
  project_id: string
  invitation_token: string
  expires_at: string
  bus_stop_ref?: string
  site_address?: string
  council_name?: string
  invited_by_name?: string
}

serve(async (req) => {
  try {
    const { record } = await req.json()
    
    if (!record) {
      return new Response(
        JSON.stringify({ error: 'No record provided' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Return immediately to avoid timeout, then process asynchronously
    const response = new Response(
      JSON.stringify({ success: true, message: 'Email sending initiated' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )

    // Process email sending asynchronously (fire-and-forget)
    sendEmailAsync(record).catch(err => {
      console.error('Async email send failed:', err)
    })

    return response
  } catch (error) {
    console.error('Error in send-surveyor-email function:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})

async function sendEmailAsync(record: any) {
  try {
    // Fetch project and user data in parallel
    const [projectData, userData] = await Promise.all([
      fetch(
        `${Deno.env.get('SUPABASE_URL')}/rest/v1/projects?id=eq.${record.project_id}&select=*,bus_stop_refs(*),tenants(*)`,
        {
          headers: {
            'apikey': Deno.env.get('SUPABASE_ANON_KEY') || '',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
        }
      ).then(res => res.json()),
      fetch(
        `${Deno.env.get('SUPABASE_URL')}/rest/v1/tenant_members?user_id=eq.${record.invited_by}&select=*,users(*)`,
        {
          headers: {
            'apikey': Deno.env.get('SUPABASE_ANON_KEY') || '',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          },
        }
      ).then(res => res.json())
    ])

    const project = projectData?.[0]
    const busStop = project?.bus_stop_refs
    const tenant = project?.tenants
    const invitedByUser = userData?.[0]?.users

    // Construct survey link with URL-encoded token
    const surveyLink = `${Deno.env.get('PUBLIC_SITE_URL')}/survey/${encodeURIComponent(record.invitation_token)}`
    
    // Calculate days until expiry
    const expiryDate = new Date(record.expires_at)
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))

    // Send email via Resend
    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Faces NGO <facesos@faces.mt>',
        to: [record.surveyor_email],
        subject: `Survey Request: ${busStop?.tm_ref || 'Bus Shelter Site'} - ${tenant?.name || 'Council'}`,
        html: generateEmailHTML({
          surveyorEmail: record.surveyor_email,
          surveyLink,
          busStopRef: busStop?.tm_ref,
          siteAddress: busStop?.street_name || project?.site_address,
          coordinates: busStop?.coordinates || busStop?.location,
          latitude: busStop?.latitude,
          longitude: busStop?.longitude,
          councilName: tenant?.name,
          invitedByName: invitedByUser?.name || 'Council Administrator',
          expiryDate: expiryDate.toLocaleDateString('en-GB'),
          daysUntilExpiry,
          additionalNotes: record.additional_notes,
        }),
      }),
    })

    const emailResult = await emailResponse.json()

    if (!emailResponse.ok) {
      console.error('Email send failed:', emailResult)
      
      // Update invitation status to failed
      await fetch(
        `${Deno.env.get('SUPABASE_URL')}/rest/v1/surveyor_invitations?id=eq.${record.id}`,
        {
          method: 'PATCH',
          headers: {
            'apikey': Deno.env.get('SUPABASE_ANON_KEY') || '',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal',
          },
          body: JSON.stringify({
            email_status: 'failed',
            email_error: emailResult.message || 'Failed to send email',
            updated_at: new Date().toISOString(),
          }),
        }
      )

      return new Response(
        JSON.stringify({ error: 'Failed to send email', details: emailResult }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Update invitation with Resend email ID and mark as sent
    await fetch(
      `${Deno.env.get('SUPABASE_URL')}/rest/v1/surveyor_invitations?id=eq.${record.id}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': Deno.env.get('SUPABASE_ANON_KEY') || '',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify({
          email_status: 'sent',
          email_sent_at: new Date().toISOString(),
          resend_email_id: emailResult.id,
          updated_at: new Date().toISOString(),
        }),
      }
    )

    console.log('Email sent successfully:', {
      resendEmailId: emailResult.id,
      surveyorEmail: record.surveyor_email,
      invitationId: record.id
    })

  } catch (error) {
    console.error('Async email send failed:', error)
    // Update invitation with error
    await fetch(
      `${Deno.env.get('SUPABASE_URL')}/rest/v1/surveyor_invitations?id=eq.${record.id}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': Deno.env.get('SUPABASE_ANON_KEY') || '',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email_status: 'failed',
          email_error: error.message || 'Unknown error',
          updated_at: new Date().toISOString(),
        }),
      }
    )
  }
}

function generateEmailHTML(data: {
  surveyorEmail: string
  surveyLink: string
  busStopRef?: string
  siteAddress?: string
  coordinates?: any
  latitude?: number
  longitude?: number
  councilName?: string
  invitedByName: string
  expiryDate: string
  daysUntilExpiry: number
  additionalNotes?: string
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Survey Request - Faces NGO</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">
                🏗️ Site Survey Request
              </h1>
              <p style="color: #e0e7ff; margin: 10px 0 0 0; font-size: 14px;">
                Faces NGO - Bus Shelter Management System
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Dear Surveyor,
              </p>

              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                You have been requested by <strong>${data.councilName}</strong> to conduct a site survey for a proposed bus shelter location.
              </p>

              <!-- Site Information Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #eff6ff; border-left: 4px solid #2563eb; border-radius: 4px; margin: 30px 0;">
                <tr>
                  <td style="padding: 20px;">
                    <h3 style="color: #1e40af; margin: 0 0 15px 0; font-size: 18px;">📍 Site Information</h3>
                    ${data.busStopRef ? `<p style="margin: 8px 0; color: #374151;"><strong>TM Reference:</strong> ${data.busStopRef}</p>` : ''}
                    ${data.siteAddress ? `<p style="margin: 8px 0; color: #374151;"><strong>Location:</strong> ${data.siteAddress}</p>` : ''}
                    ${data.latitude && data.longitude ? `
                    <p style="margin: 8px 0; color: #374151;">
                      <strong>📌 Coordinates:</strong> 
                      <span style="font-family: monospace; background: #dbeafe; padding: 2px 6px; border-radius: 3px;">
                        ${data.latitude.toFixed(6)}, ${data.longitude.toFixed(6)}
                      </span>
                      <br>
                      <a href="https://www.google.com/maps?q=${data.latitude},${data.longitude}" 
                         style="color: #2563eb; text-decoration: none; font-size: 13px; margin-top: 4px; display: inline-block;"
                         target="_blank">
                        📱 Open in Google Maps →
                      </a>
                    </p>
                    ` : ''}
                    <p style="margin: 8px 0; color: #374151;"><strong>Requested by:</strong> ${data.invitedByName}</p>
                    <p style="margin: 8px 0; color: #374151;"><strong>Council:</strong> ${data.councilName}</p>
                  </td>
                </tr>
              </table>

              ${data.additionalNotes ? `
              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; color: #92400e; font-size: 14px;"><strong>📝 Additional Notes:</strong></p>
                <p style="margin: 10px 0 0 0; color: #92400e; font-size: 14px;">${data.additionalNotes}</p>
              </div>
              ` : ''}

              <!-- Survey Requirements -->
              <h3 style="color: #1f2937; margin: 30px 0 15px 0; font-size: 18px;">📋 Survey Requirements</h3>
              
              <div style="background-color: #f9fafb; border-radius: 4px; padding: 20px; margin: 15px 0;">
                <h4 style="color: #374151; margin: 0 0 10px 0; font-size: 16px;">📁 CAD/GIS Files (DXF, GeoJSON, or Shapefile):</h4>
                <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280; font-size: 14px; line-height: 1.8;">
                  <li>Site Location Plan (1:2500)</li>
                  <li><strong>Block Plan (1:500)</strong> - PA Malta requirement</li>
                  <li>Topographic Survey (1:50)</li>
                  <li>Tree Constraints Plan (BS 5837:2012)</li>
                  <li>Utilities Plan</li>
                </ul>

                <h4 style="color: #374151; margin: 20px 0 10px 0; font-size: 16px;">🔧 Required CAD Layers (ISO 13567):</h4>
                <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280; font-size: 14px; line-height: 1.8;">
                  <li><strong>PAVEMENT</strong> or <strong>SV-PAVEMENT-EXIST</strong> - Width, surface type, condition</li>
                  <li><strong>ROAD</strong> or <strong>SV-ROAD-EXIST</strong> - Width, surface type, road class</li>
                  <li><strong>KERB</strong> or <strong>SV-KERB-EXIST</strong> - Height (mm), type, material</li>
                  <li><strong>TREE</strong> or <strong>SV-TREE-EXIST</strong> - Species, DBH, height, RPA, category</li>
                  <li><strong>UTILITY</strong> (optional) - Type, depth, owner</li>
                </ul>

                <p style="margin: 15px 0 0 0; padding: 10px; background-color: #dbeafe; border-radius: 4px; color: #1e40af; font-size: 13px;">
                  ⚡ <strong>Platform will auto-extract measurements from these layers</strong>
                </p>

                <h4 style="color: #374151; margin: 20px 0 10px 0; font-size: 16px;">📄 Documentation:</h4>
                <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280; font-size: 14px; line-height: 1.8;">
                  <li>PDF Survey Report with measurements table</li>
                  <li>Tree Survey Schedule (BS 5837:2012)</li>
                  <li><strong>Minimum 3 site photographs</strong> (JPEG) - labeled with orientation (North, South, East, West)</li>
                  <li>Excel/CSV coordinate data (optional)</li>
                </ul>
              </div>

              <!-- Deadline Warning -->
              <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; border-radius: 4px; padding: 15px; margin: 25px 0;">
                <p style="margin: 0; color: #991b1b; font-size: 14px;">
                  ⏰ <strong>Delivery Deadline:</strong> ${data.expiryDate} (${data.daysUntilExpiry} days remaining)
                </p>
              </div>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 35px 0;">
                <tr>
                  <td align="center">
                    <a href="${data.surveyLink}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 6px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 6px rgba(37, 99, 235, 0.3);">
                      🔗 Access Survey Portal
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color: #6b7280; font-size: 13px; text-align: center; margin: 20px 0;">
                Or copy this link: <a href="${data.surveyLink}" style="color: #2563eb; word-break: break-all;">${data.surveyLink}</a>
              </p>

              <!-- What Happens Next -->
              <div style="background-color: #f0fdf4; border-radius: 4px; padding: 20px; margin: 30px 0;">
                <h4 style="color: #166534; margin: 0 0 10px 0; font-size: 16px;">✅ What happens next?</h4>
                <ol style="margin: 10px 0; padding-left: 20px; color: #166534; font-size: 14px; line-height: 1.8;">
                  <li>Click the link above to access the secure survey portal</li>
                  <li>Review site information and requirements</li>
                  <li>Conduct the site survey</li>
                  <li>Upload CAD/GIS files and documentation via the portal</li>
                  <li>Survey automatically submitted to Faces NGO for review</li>
                </ol>
              </div>

              <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 25px 0 0 0;">
                If you have any questions or need assistance, please contact ${data.councilName} or reply to this email.
              </p>

              <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 15px 0 0 0;">
                Best regards,<br>
                <strong>Faces NGO</strong><br>
                Bus Shelter Management System
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 30px; border-top: 1px solid #e5e7eb;">
              <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
                This is an automated message from the Faces NGO Bus Shelter Management System.<br>
                Please do not reply directly to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}
