# Email Notification Integration Guide

## ✅ IMPLEMENTED COMPONENTS

### 1. Email Templates (6 total)
- `mayor-authorization-request.html`
- `surveyor-invitation.html`
- `architect-invitation.html`
- `task-reminder.html`
- `status-update.html`
- `comment-mention.html`

### 2. Edge Function
- **Deployed:** `send-email` function
- **URL:** `https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/send-email`
- **Provider:** Resend API
- **Logging:** Automatic to `notification_log` table

### 3. Database
- **Table:** `notification_preferences` (created)
- **RLS Policies:** Enabled (users can only manage their own preferences)

### 4. Frontend Service
- **File:** `src/services/EmailService.ts`
- **Methods:** 6 helper methods for each email type

---

## 🔌 INTEGRATION EXAMPLES

### Example 1: Status Change Notification

```typescript
// In ProjectRepository.ts or StatusTransitionDialog.tsx
import { EmailService } from '@/services/EmailService';

async function handleStatusTransition(projectId: string, newStatus: string) {
  // ... existing status transition logic ...
  
  // Send email notification
  const project = await getProject(projectId);
  const user = await getCurrentUser();
  
  await EmailService.sendStatusUpdate({
    userEmail: project.owner_email,
    userName: project.owner_name,
    busStopId: project.bus_stop_id,
    streetName: project.street_name,
    locality: project.locality,
    oldStatus: project.status,
    newStatus: newStatus,
    changedByName: user.name,
    changeDate: new Date().toLocaleDateString(),
    projectUrl: `${window.location.origin}/app/projects/${projectId}`,
    settingsUrl: `${window.location.origin}/app/settings`,
    projectId: projectId,
  });
}
```

### Example 2: Mayor Authorization Request

```typescript
// In ApplicationAuthorizationService.ts
import { EmailService } from '@/services/EmailService';

async function submitForMayorAuthorization(projectId: string) {
  // ... create authorization record ...
  
  // Send email to mayor
  const mayor = await getMayorForCouncil(councilId);
  const project = await getProject(projectId);
  
  await EmailService.sendMayorAuthorizationRequest({
    mayorEmail: mayor.email,
    mayorName: mayor.name,
    busStopId: project.bus_stop_id,
    streetName: project.street_name,
    locality: project.locality,
    councilName: project.council_name,
    executiveSecretaryName: currentUser.name,
    submittedDate: new Date().toLocaleDateString(),
    authorizationUrl: `${window.location.origin}/app/authorize/${authToken}`,
    projectId: projectId,
  });
}
```

### Example 3: Task Reminder (Scheduled)

```typescript
// In a scheduled job or cron function
import { EmailService } from '@/services/EmailService';

async function sendTaskReminders() {
  const overdueTasks = await getOverdueTasks();
  
  for (const task of overdueTasks) {
    // Check user preferences first
    const shouldSend = await EmailService.checkNotificationPreference(
      task.assigned_user_id,
      task.tenant_id,
      'task_reminders'
    );
    
    if (!shouldSend) continue;
    
    await EmailService.sendTaskReminder({
      userEmail: task.assigned_user_email,
      userName: task.assigned_user_name,
      taskTitle: task.title,
      busStopId: task.project.bus_stop_id,
      streetName: task.project.street_name,
      locality: task.project.locality,
      priority: task.priority,
      priorityLabel: task.priority_label,
      dueDate: task.due_date,
      isOverdue: true,
      overdueDays: calculateOverdueDays(task.due_date),
      taskDescription: task.description,
      taskUrl: `${window.location.origin}/app/tasks/${task.id}`,
      settingsUrl: `${window.location.origin}/app/settings`,
      projectId: task.project_id,
    });
  }
}
```

### Example 4: Comment @Mention

```typescript
// In CommentRepository.ts
import { EmailService } from '@/services/EmailService';

async function createComment(comment: Comment) {
  // ... create comment in database ...
  
  // Parse mentions and send emails
  const mentions = parseMentions(comment.text);
  
  for (const mention of mentions) {
    const mentionedUser = await getUserByEmail(mention.email);
    
    // Check preferences
    const shouldSend = await EmailService.checkNotificationPreference(
      mentionedUser.id,
      comment.tenant_id,
      'comment_mentions'
    );
    
    if (!shouldSend) continue;
    
    await EmailService.sendCommentMention({
      userEmail: mentionedUser.email,
      userName: mentionedUser.name,
      mentionedByName: currentUser.name,
      mentionedByTenant: currentUser.tenant_name,
      busStopId: project.bus_stop_id,
      streetName: project.street_name,
      locality: project.locality,
      commentType: comment.comment_type,
      commentDate: new Date().toLocaleDateString(),
      commentText: comment.text,
      requiresResponse: comment.requires_response,
      commentUrl: `${window.location.origin}/app/projects/${project.id}#comment-${comment.id}`,
      settingsUrl: `${window.location.origin}/app/settings`,
      projectId: project.id,
    });
  }
}
```

---

## 🎯 RECOMMENDED INTEGRATION POINTS

### High Priority
1. **Mayor Authorization** - When Executive Secretary submits for approval
2. **Surveyor Invitation** - When Council invites surveyor (already exists, update to use new service)
3. **Status Changes** - When project status transitions
4. **@Mentions** - When user is mentioned in comment

### Medium Priority
5. **Task Reminders** - Daily cron job for overdue tasks
6. **Architect Invitation** - When Council engages architect

---

## 🔧 CONFIGURATION REQUIRED

### Environment Variables (Supabase Dashboard)
```bash
RESEND_API_KEY=re_xxxxxxxxxxxxx  # Get from resend.com
```

### Resend Setup
1. Sign up at https://resend.com
2. Verify domain: `faces.com.mt`
3. Create API key
4. Add to Supabase Edge Function secrets

---

## ✅ TESTING

### Test Email Sending
```typescript
import { EmailService } from '@/services/EmailService';

// Test in browser console or component
await EmailService.sendEmail({
  to: 'your-email@example.com',
  template: 'status-update',
  data: {
    userName: 'Test User',
    busStopId: 'BS001',
    streetName: 'Main Street',
    locality: 'Valletta',
    oldStatus: 'Draft',
    newStatus: 'Under Review',
    changedByName: 'Admin',
    changeDate: new Date().toLocaleDateString(),
    projectUrl: window.location.origin,
    settingsUrl: window.location.origin,
  },
  projectId: 'test-project-id',
});
```

---

## 📊 MONITORING

### Check Notification Log
```sql
SELECT 
  recipient_email,
  subject,
  type,
  delivery_status,
  sent_at,
  opened_at,
  clicked_at
FROM notification_log
ORDER BY sent_at DESC
LIMIT 100;
```

### Check User Preferences
```sql
SELECT 
  u.email,
  t.name as tenant,
  np.*
FROM notification_preferences np
JOIN auth.users u ON u.id = np.user_id
JOIN tenants t ON t.id = np.tenant_id
ORDER BY np.created_at DESC;
```

---

## 🚀 DEPLOYMENT STATUS

- ✅ Email templates created
- ✅ Edge Function deployed
- ✅ Database table created
- ✅ RLS policies enabled
- ✅ Frontend service created
- ⏳ Integration into workflows (manual step)
- ⏳ Resend API key configuration (manual step)
- ⏳ Domain verification (manual step)

**Next Steps:**
1. Configure Resend API key in Supabase
2. Integrate EmailService calls into existing workflows
3. Test with real email delivery
4. Monitor notification_log for delivery status
