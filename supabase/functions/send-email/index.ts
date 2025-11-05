import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface EmailRequest {
  to: string
  template: 'mayor-authorization-request' | 'surveyor-invitation' | 'architect-invitation' | 'task-reminder' | 'status-update' | 'comment-mention' | 'user-invitation'
  data: Record<string, any>
  projectId?: string
}

const templates = {
  'mayor-authorization-request': {
    subject: '🏛️ Mayor Authorization Required - Bus Shelter Application',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'surveyor-invitation': {
    subject: '📐 Survey Invitation - Bus Shelter Project',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'architect-invitation': {
    subject: '🏗️ Planning Application - Architect Invitation',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'task-reminder': {
    subject: '📋 Task Reminder - {{taskTitle}}',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'status-update': {
    subject: '📊 Project Status Update - {{busStopId}}',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'comment-mention': {
    subject: '💬 You were mentioned in a comment - {{busStopId}}',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
  'user-invitation': {
    subject: '🎉 You\'re Invited to Join Faces - {{councilName}}',
    from: 'Faces NGO <notifications@faces.com.mt>',
  },
}

function renderTemplate(template: string, data: Record<string, any>): string {
  // Simple Mustache-style template rendering
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return data[key] || match
  }).replace(/\{\{#(\w+)\}\}(.*?)\{\{\/\1\}\}/gs, (match, key, content) => {
    return data[key] ? content : ''
  }).replace(/\{\{\^(\w+)\}\}(.*?)\{\{\/\1\}\}/gs, (match, key, content) => {
    return !data[key] ? content : ''
  })
}

async function loadTemplate(templateName: string): Promise<string> {
  // Try to load HTML template file
  try {
    const templatePath = `./templates/${templateName}.html`
    const templateFile = await Deno.readTextFile(templatePath)
    return templateFile
  } catch (error) {
    console.warn(`Template file not found for ${templateName}, using fallback`)
    // Fallback basic template
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"></head>
      <body>
        <h1>{{title}}</h1>
        <p>{{message}}</p>
        <a href="{{actionUrl}}">{{actionText}}</a>
      </body>
      </html>
    `
  }
}

serve(async (req) => {
  // CORS headers
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  try {
    const { to, template, data, projectId }: EmailRequest = await req.json()

    if (!to || !template) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: to, template' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const templateConfig = templates[template]
    if (!templateConfig) {
      return new Response(
        JSON.stringify({ error: 'Invalid template name' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Render subject with data
    const subject = renderTemplate(templateConfig.subject, data)

    // Load and render HTML template
    const htmlTemplate = await loadTemplate(template)
    const html = renderTemplate(htmlTemplate, data)

    // Send email via Resend
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: templateConfig.from,
        to: [to],
        subject,
        html,
      }),
    })

    const resendData = await resendResponse.json()

    if (!resendResponse.ok) {
      throw new Error(`Resend API error: ${JSON.stringify(resendData)}`)
    }

    // Log to notification_log table
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    
    await supabase.from('notification_log').insert({
      project_id: projectId,
      recipient_email: to,
      subject,
      body: html,
      type: template,
      sent_at: new Date().toISOString(),
      delivery_status: 'sent',
    })

    return new Response(
      JSON.stringify({
        success: true,
        emailId: resendData.id,
        message: 'Email sent successfully',
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error) {
    console.error('Error sending email:', error)
    
    return new Response(
      JSON.stringify({
        error: error.message,
        success: false,
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  }
})
