# Send Surveyor Email - Edge Function

## Purpose
Automatically sends professional email invitations to surveyors when a survey request is created.

## Features
- ✅ Beautiful HTML email template
- ✅ Comprehensive survey requirements (GIS layers, ISO standards)
- ✅ Secure magic link with 30-day expiry
- ✅ Email tracking (sent, delivered, opened, clicked)
- ✅ Automatic status updates in database

## Setup

### 1. Install Resend (Email Service)
```bash
# Sign up at https://resend.com (free tier: 100 emails/day)
# Get your API key from dashboard
```

### 2. Set Environment Variables in Supabase
Go to Supabase Dashboard → Project Settings → Edge Functions → Add secrets:

```bash
RESEND_API_KEY=re_xxxxxxxxxxxxx
PUBLIC_SITE_URL=https://your-domain.com
```

### 3. Deploy the Edge Function
```bash
# Deploy to Supabase
npx supabase functions deploy send-surveyor-email

# Or deploy all functions
npx supabase functions deploy
```

### 4. Set Database Configuration
Run this SQL in Supabase SQL Editor:

```sql
-- Set Supabase URL and service role key for webhook
ALTER DATABASE postgres SET app.supabase_url = 'https://dmejdxjbvzltxwrafdub.supabase.co';
ALTER DATABASE postgres SET app.supabase_service_role_key = 'YOUR_SERVICE_ROLE_KEY';
```

### 5. Enable pg_net Extension
```sql
-- Enable HTTP client extension for webhooks
CREATE EXTENSION IF NOT EXISTS pg_net;
```

## How It Works

1. **Council creates survey request** → `surveyor_invitations` table INSERT
2. **Database trigger fires** → Calls Edge Function via webhook
3. **Edge Function runs** → Fetches project details, generates email
4. **Email sent via Resend** → Professional HTML email delivered
5. **Status updated** → `email_status` = 'delivered', `email_delivered_at` timestamp
6. **Surveyor receives email** → Clicks link, tracked in database

## Email Tracking

The system tracks:
- `email_sent_at` - When Edge Function sends email
- `email_delivered_at` - When Resend confirms delivery
- `email_opened_at` - When surveyor opens email (tracking pixel)
- `email_clicked_at` - When surveyor clicks survey link
- `accessed_at` - When surveyor accesses survey page

## Email Template Includes

- 📍 Site information (TM ref, address, council)
- 📋 Complete survey requirements
- 🔧 Required CAD layers (ISO 13567 standard)
- 📁 File format specifications (DXF, GeoJSON, Shapefile)
- 📄 Documentation requirements
- ⏰ Deadline countdown
- 🔗 Secure magic link
- ✅ Step-by-step instructions

## Testing

### Test Locally
```bash
# Serve function locally
npx supabase functions serve send-surveyor-email

# Test with curl
curl -i --location --request POST 'http://localhost:54321/functions/v1/send-surveyor-email' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"record":{"id":"test-id","surveyor_email":"test@example.com","project_id":"project-id","invitation_token":"test-token","expires_at":"2025-11-26T10:00:00Z"}}'
```

### Test in Production
1. Create a survey request from the UI
2. Check Supabase Edge Function logs
3. Check email inbox
4. Verify database updates

## Troubleshooting

### Email not sending
- Check Resend API key is set correctly
- Check Edge Function logs in Supabase dashboard
- Verify `pg_net` extension is enabled
- Check database configuration settings

### Email sent but not received
- Check spam folder
- Verify email address is correct
- Check Resend dashboard for delivery status
- Verify sender domain is configured in Resend

### Database trigger not firing
- Check trigger exists: `SELECT * FROM pg_trigger WHERE tgname = 'trigger_surveyor_invitation_email';`
- Check function exists: `SELECT * FROM pg_proc WHERE proname = 'trigger_surveyor_email_webhook';`
- Check `pg_net` extension: `SELECT * FROM pg_extension WHERE extname = 'pg_net';`

## Alternative Email Providers

You can easily swap Resend for:
- **SendGrid** - Change API endpoint and headers
- **AWS SES** - Use AWS SDK
- **Mailgun** - Change API endpoint
- **Postmark** - Change API endpoint

Just update the fetch call in `index.ts` to match your provider's API.

## Cost

**Resend Free Tier:**
- 100 emails/day
- 3,000 emails/month
- Perfect for testing and small deployments

**Paid Plans:**
- $20/month for 50,000 emails
- $80/month for 1,000,000 emails

## Security

- ✅ Service role key never exposed to client
- ✅ Magic links expire after 30 days
- ✅ Tokens are cryptographically secure (32 bytes)
- ✅ HTTPS only
- ✅ No sensitive data in email body
