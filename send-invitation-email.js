// Manual script to send invitation email
// Run with: node send-invitation-email.js

const SUPABASE_URL = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'YOUR_SERVICE_ROLE_KEY'; // Replace with actual key from .env or Supabase dashboard

const inviteData = {
  to: 'pabloschonwiesner@gmail.com',
  template: 'user-invitation',
  data: {
    title: '',
    firstName: 'Pablo',
    lastName: 'Schonwiesner',
    councilName: 'Sliema Local Council',
    designation: 'Executive Secretary',
    email: 'pabloschonwiesner@gmail.com',
    invitationUrl: 'https://your-app-url.com/register?token=267f1572-d40b-43e7-8bf2-7105bd4fe038',
    expiryDate: '01/04/2026',
    supportUrl: 'https://your-app-url.com/support'
  }
};

async function sendEmail() {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
      },
      body: JSON.stringify(inviteData)
    });

    const result = await response.json();
    
    if (response.ok) {
      console.log('✅ Email sent successfully!');
      console.log('Email ID:', result.emailId);
      
      // Mark as sent in database
      console.log('\nNow update the database with:');
      console.log("SELECT mark_invite_email_sent('db1ed0f2-99a4-47d4-b548-cd1c77e8468a'::uuid);");
    } else {
      console.error('❌ Failed to send email:', result);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

sendEmail();
