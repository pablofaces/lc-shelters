// Utility to manually send invitation emails
import { supabase } from '@/integrations/supabase/client'

export interface InvitationEmailData {
  inviteId: string
  email: string
  role: string
  token: string
  tenantName: string
  expiryDate: string
}

export async function sendInvitationEmail(data: InvitationEmailData) {
  try {
    // Get the base URL from window location
    const baseUrl = window.location.origin
    
    // Prepare email data
    const emailPayload = {
      to: data.email,
      template: 'user-invitation',
      data: {
        title: '',
        firstName: data.email.split('@')[0],
        lastName: '',
        councilName: data.tenantName,
        designation: data.role.replace('_', ' '),
        email: data.email,
        invitationUrl: `${baseUrl}/register?token=${data.token}`,
        expiryDate: data.expiryDate,
        supportUrl: `${baseUrl}/support`
      }
    }

    // Call the send-email Edge Function
    const { data: result, error } = await supabase.functions.invoke('send-email', {
      body: emailPayload
    })

    if (error) {
      console.error('Error sending email:', error)
      throw error
    }

    // Mark email as sent in database
    if (result?.success) {
      const { error: updateError } = await supabase.rpc('mark_invite_email_sent', {
        p_invite_id: data.inviteId,
        p_email_id: result.emailId
      })

      if (updateError) {
        console.error('Error updating invite status:', updateError)
      }
    }

    return result
  } catch (error) {
    console.error('Failed to send invitation email:', error)
    throw error
  }
}

// Function to send email for a specific invite ID
export async function sendInvitationEmailById(inviteId: string) {
  try {
    // Get invite details
    const { data: emailData, error } = await supabase.rpc('get_invite_email_data', {
      p_invite_id: inviteId
    })

    if (error) throw error
    if (!emailData) throw new Error('Invite not found')

    // Call the send-email Edge Function directly with the prepared data
    const { data: result, error: sendError } = await supabase.functions.invoke('send-email', {
      body: emailData
    })

    if (sendError) throw sendError

    // Mark as sent
    if (result?.success) {
      await supabase.rpc('mark_invite_email_sent', {
        p_invite_id: inviteId,
        p_email_id: result.emailId
      })
    }

    return result
  } catch (error) {
    console.error('Failed to send invitation email:', error)
    throw error
  }
}
