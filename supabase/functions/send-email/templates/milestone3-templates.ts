// Milestone 3: Email Templates for Architect Workflow

export interface EmailTemplate {
  subject: string
  html: string
  text?: string
}

// 1. Technical Pack Ready Notification
export const technicalPackReadyTemplate = (data: {
  tenantName: string
  projectId: string
  busStopId: string
  packTitle: string
  reviewDeadline: string
  reviewUrl: string
  facesContact: string
}): EmailTemplate => ({
  subject: `Technical Package Ready for Review - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .info-box { background: white; border-left: 4px solid #2563eb; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Technical Package Ready for Review</h1>
        </div>
        
        <div class="content">
          <p>Dear ${data.tenantName},</p>
          
          <p>Faces NGO has prepared a technical positioning package for your review and approval.</p>
          
          <div class="info-box">
            <strong>Project Details:</strong><br>
            Bus Stop: ${data.busStopId}<br>
            Package: ${data.packTitle}<br>
            Review Deadline: ${data.reviewDeadline}
          </div>
          
          <p>Please review the technical package and provide your approval or feedback.</p>
          
          <a href="${data.reviewUrl}" class="button">Review Technical Package</a>
          
          <p><strong>What's included:</strong></p>
          <ul>
            <li>Positioning drawings and CAD files</li>
            <li>Technical specifications</li>
            <li>Site analysis documentation</li>
            <li>Installation guidelines</li>
          </ul>
          
          <p>If you have any questions, please contact ${data.facesContact}.</p>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
          <p>This is an automated notification. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Technical Package Ready for Review - ${data.busStopId}\n\nDear ${data.tenantName},\n\nFaces NGO has prepared a technical positioning package for your review.\n\nBus Stop: ${data.busStopId}\nPackage: ${data.packTitle}\nReview Deadline: ${data.reviewDeadline}\n\nReview here: ${data.reviewUrl}\n\nContact: ${data.facesContact}`
})

// 2. Architect Reminder (7, 3, 1 day before deadline)
export const architectReminderTemplate = (data: {
  architectName: string
  daysRemaining: number
  projectId: string
  busStopId: string
  deadline: string
  portalUrl: string
}): EmailTemplate => ({
  subject: `Reminder: PA Application Due in ${data.daysRemaining} Day${data.daysRemaining > 1 ? 's' : ''} - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: ${data.daysRemaining === 1 ? '#dc2626' : '#f59e0b'}; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 15px 0; }
        .urgent { background: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${data.daysRemaining === 1 ? '⚠️ URGENT' : '⏰'} Deadline Reminder</h1>
        </div>
        
        <div class="content">
          <p>Dear ${data.architectName},</p>
          
          <div class="${data.daysRemaining === 1 ? 'urgent' : 'warning'}">
            <strong>${data.daysRemaining === 1 ? 'URGENT: ' : ''}Your PA application is due in ${data.daysRemaining} day${data.daysRemaining > 1 ? 's' : ''}!</strong><br>
            Deadline: ${data.deadline}
          </div>
          
          <p>This is a reminder that your Planning Authority application for bus stop ${data.busStopId} is due soon.</p>
          
          <p><strong>What you need to do:</strong></p>
          <ul>
            <li>Complete the PA application draft</li>
            <li>Upload all required documents</li>
            <li>Submit for tenant review</li>
          </ul>
          
          <a href="${data.portalUrl}" class="button">Access Architect Portal</a>
          
          ${data.daysRemaining === 1 ? '<p><strong>⚠️ If you need more time, please request an extension immediately.</strong></p>' : '<p>If you need more time, you can request an extension through the portal.</p>'}
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `${data.daysRemaining === 1 ? 'URGENT: ' : ''}PA Application Due in ${data.daysRemaining} Day${data.daysRemaining > 1 ? 's' : ''}\n\nDear ${data.architectName},\n\nYour PA application for ${data.busStopId} is due on ${data.deadline}.\n\nAccess portal: ${data.portalUrl}`
})

// 3. Extension Request Notification
export const extensionRequestTemplate = (data: {
  tenantName: string
  architectEmail: string
  reason: string
  requestedDays: number
  currentDeadline: string
  newDeadline: string
  approvalUrl: string
  projectId: string
  busStopId: string
}): EmailTemplate => ({
  subject: `Extension Request from Architect - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .info-box { background: white; border-left: 4px solid #2563eb; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Extension Request Received</h1>
        </div>
        
        <div class="content">
          <p>Dear ${data.tenantName},</p>
          
          <p>The architect has requested an extension for the PA application deadline.</p>
          
          <div class="info-box">
            <strong>Request Details:</strong><br>
            Bus Stop: ${data.busStopId}<br>
            Architect: ${data.architectEmail}<br>
            Extension Requested: ${data.requestedDays} days<br>
            Current Deadline: ${data.currentDeadline}<br>
            Proposed New Deadline: ${data.newDeadline}
          </div>
          
          <div class="info-box">
            <strong>Reason:</strong><br>
            ${data.reason}
          </div>
          
          <p>Please review and approve or deny this extension request.</p>
          
          <a href="${data.approvalUrl}" class="button">Review Extension Request</a>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Extension Request - ${data.busStopId}\n\nDear ${data.tenantName},\n\nThe architect (${data.architectEmail}) has requested a ${data.requestedDays}-day extension.\n\nReason: ${data.reason}\n\nCurrent Deadline: ${data.currentDeadline}\nProposed New Deadline: ${data.newDeadline}\n\nReview here: ${data.approvalUrl}`
})

// 4. Extension Approved
export const extensionApprovedTemplate = (data: {
  architectEmail: string
  approvedDays: number
  newDeadline: string
  portalUrl: string
  projectId: string
  busStopId: string
  tenantName: string
}): EmailTemplate => ({
  subject: `Extension Request Approved - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #10b981; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .success-box { background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ Extension Request Approved</h1>
        </div>
        
        <div class="content">
          <p>Dear Architect,</p>
          
          <div class="success-box">
            <strong>Good news! Your extension request has been approved by ${data.tenantName}.</strong>
          </div>
          
          <p><strong>Extension Details:</strong></p>
          <ul>
            <li>Bus Stop: ${data.busStopId}</li>
            <li>Additional Time: ${data.approvedDays} days</li>
            <li>New Deadline: ${data.newDeadline}</li>
          </ul>
          
          <p>You now have additional time to complete and submit the PA application.</p>
          
          <a href="${data.portalUrl}" class="button">Access Architect Portal</a>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Extension Approved - ${data.busStopId}\n\nDear Architect,\n\nYour extension request has been approved by ${data.tenantName}.\n\nAdditional Time: ${data.approvedDays} days\nNew Deadline: ${data.newDeadline}\n\nAccess portal: ${data.portalUrl}`
})

// 5. Extension Denied
export const extensionDeniedTemplate = (data: {
  architectEmail: string
  denialReason: string
  currentDeadline: string
  portalUrl: string
  projectId: string
  busStopId: string
  tenantName: string
}): EmailTemplate => ({
  subject: `Extension Request Denied - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #dc2626; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .warning-box { background: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Extension Request Denied</h1>
        </div>
        
        <div class="content">
          <p>Dear Architect,</p>
          
          <div class="warning-box">
            <strong>Your extension request has been denied by ${data.tenantName}.</strong>
          </div>
          
          <p><strong>Reason:</strong></p>
          <p>${data.denialReason}</p>
          
          <p><strong>Current Deadline:</strong> ${data.currentDeadline}</p>
          
          <p>Please ensure you submit the PA application by the original deadline.</p>
          
          <a href="${data.portalUrl}" class="button">Access Architect Portal</a>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `Extension Denied - ${data.busStopId}\n\nDear Architect,\n\nYour extension request has been denied by ${data.tenantName}.\n\nReason: ${data.denialReason}\n\nCurrent Deadline: ${data.currentDeadline}\n\nAccess portal: ${data.portalUrl}`
})

// 6. PA Draft Submitted
export const paDraftSubmittedTemplate = (data: {
  tenantName: string
  architectEmail: string
  projectId: string
  busStopId: string
  reviewUrl: string
  submittedDate: string
}): EmailTemplate => ({
  subject: `PA Draft Submitted for Review - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .info-box { background: white; border-left: 4px solid #2563eb; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>PA Draft Ready for Review</h1>
        </div>
        
        <div class="content">
          <p>Dear ${data.tenantName},</p>
          
          <p>The architect has submitted the Planning Authority application draft for your review.</p>
          
          <div class="info-box">
            <strong>Submission Details:</strong><br>
            Bus Stop: ${data.busStopId}<br>
            Architect: ${data.architectEmail}<br>
            Submitted: ${data.submittedDate}
          </div>
          
          <p>Please review the PA application draft and provide your approval or feedback.</p>
          
          <p><strong>Review checklist:</strong></p>
          <ul>
            <li>All required documents included</li>
            <li>Drawings meet specifications</li>
            <li>Application details are accurate</li>
            <li>Supporting documentation is complete</li>
          </ul>
          
          <a href="${data.reviewUrl}" class="button">Review PA Draft</a>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `PA Draft Submitted - ${data.busStopId}\n\nDear ${data.tenantName},\n\nThe architect (${data.architectEmail}) has submitted the PA application draft for your review.\n\nSubmitted: ${data.submittedDate}\n\nReview here: ${data.reviewUrl}`
})

// 7. PA Draft Approved
export const paDraftApprovedTemplate = (data: {
  architectEmail: string
  projectId: string
  busStopId: string
  portalUrl: string
  approvedDate: string
  tenantName: string
}): EmailTemplate => ({
  subject: `PA Draft Approved - Ready for Submission - ${data.busStopId}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #10b981; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .success-box { background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✓ PA Draft Approved</h1>
        </div>
        
        <div class="content">
          <p>Dear Architect,</p>
          
          <div class="success-box">
            <strong>Excellent! Your PA application draft has been approved by ${data.tenantName}.</strong>
          </div>
          
          <p><strong>Project Details:</strong></p>
          <ul>
            <li>Bus Stop: ${data.busStopId}</li>
            <li>Approved: ${data.approvedDate}</li>
          </ul>
          
          <p><strong>Next Steps:</strong></p>
          <ol>
            <li>Submit the application to PA Malta</li>
            <li>Obtain the PA reference number</li>
            <li>Update the status in the portal</li>
            <li>Track the PA application progress</li>
          </ol>
          
          <a href="${data.portalUrl}" class="button">Access Architect Portal</a>
          
          <p>Once you submit to PA Malta, please update the PA reference number and status in the portal.</p>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `PA Draft Approved - ${data.busStopId}\n\nDear Architect,\n\nYour PA application draft has been approved by ${data.tenantName}.\n\nApproved: ${data.approvedDate}\n\nNext: Submit to PA Malta and update the portal with the PA reference number.\n\nAccess portal: ${data.portalUrl}`
})

// 8. DNO Submitted Confirmation
export const dnoSubmittedTemplate = (data: {
  projectId: string
  busStopId: string
  enemaltaReference: string
  submittedBy: string
  submittedDate: string
  tenantName: string
  facesContact: string
}): EmailTemplate => ({
  subject: `DNO Application Submitted - ${data.enemaltaReference}`,
  html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
        .content { background: #f9fafb; padding: 20px; margin: 20px 0; }
        .info-box { background: white; border-left: 4px solid #2563eb; padding: 15px; margin: 15px 0; }
        .footer { text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>DNO Application Submitted</h1>
        </div>
        
        <div class="content">
          <p>Dear ${data.tenantName},</p>
          
          <p>The DNO (Distribution Network Operator) application has been submitted to Enemalta.</p>
          
          <div class="info-box">
            <strong>Submission Details:</strong><br>
            Bus Stop: ${data.busStopId}<br>
            Enemalta Reference: ${data.enemaltaReference}<br>
            Submitted By: ${data.submittedBy}<br>
            Submitted Date: ${data.submittedDate}
          </div>
          
          <p>Enemalta will review the application and provide approval for the electrical connection.</p>
          
          <p><strong>Next Steps:</strong></p>
          <ul>
            <li>Enemalta will review the application</li>
            <li>Site inspection may be scheduled</li>
            <li>DNO approval will be issued</li>
            <li>Installation can proceed once approved</li>
          </ul>
          
          <p>You will be notified once the DNO approval is received.</p>
          
          <p>For questions, contact ${data.facesContact}.</p>
        </div>
        
        <div class="footer">
          <p>Faces NGO - Bus Shelter Management Platform</p>
        </div>
      </div>
    </body>
    </html>
  `,
  text: `DNO Application Submitted\n\nDear ${data.tenantName},\n\nThe DNO application has been submitted to Enemalta.\n\nBus Stop: ${data.busStopId}\nEnemalta Reference: ${data.enemaltaReference}\nSubmitted: ${data.submittedDate}\n\nYou will be notified once approval is received.\n\nContact: ${data.facesContact}`
})
