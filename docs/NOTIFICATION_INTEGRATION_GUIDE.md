# 🔔 NOTIFICATION SYSTEM - INTEGRATION GUIDE
**Date:** November 3, 2025, 7:15 PM  
**Status:** Integration in Progress

---

## 🎯 **QUICK START**

### **What's Ready:**
✅ Database schema  
✅ RPC functions  
✅ UI components  
✅ NotificationService  
✅ Example hook (useStatusTransition)  

### **What's Next:**
⏳ Replace existing hooks with notification-enabled versions  
⏳ Add @mention notifications  
⏳ Add task notifications  
⏳ Add deadline reminders  

---

## 📝 **INTEGRATION CHECKLIST**

### **Phase 4A: Status Changes** ✅ (Started)
- [x] Created `useStatusTransition` hook with notifications
- [ ] Replace usage in ProjectDetail.tsx
- [ ] Replace usage in Tasks.tsx
- [ ] Replace usage in FacesSubmittals.tsx
- [ ] Test all status transitions

### **Phase 4B: Mayor Authorization** ⏳
- [ ] Hook into mayor approval action
- [ ] Hook into mayor rejection action
- [ ] Test mayor notifications

### **Phase 4C: Approvals & Reviews** ⏳
- [ ] Faces approval/rejection
- [ ] Technical pack approval
- [ ] PA draft approval
- [ ] Test approval notifications

### **Phase 4D: Comments & @Mentions** ⏳
- [ ] Parse @mentions in AddCommentDialog
- [ ] Send notifications to mentioned users
- [ ] Test @mention notifications

### **Phase 4E: Tasks** ⏳
- [ ] Task assignment notifications
- [ ] Task due soon reminders
- [ ] Task overdue alerts
- [ ] Test task notifications

### **Phase 4F: Deadline Reminders** ⏳
- [ ] Survey deadline reminders (7, 3, 1 day)
- [ ] Architect deadline reminders (14, 7, 3, 1 day)
- [ ] Scheduled jobs or cron
- [ ] Test reminder notifications

---

## 🔧 **HOW TO INTEGRATE**

### **Step 1: Replace Existing Hooks**

**Before:**
```typescript
import { useMutation } from '@tanstack/react-query'

const transitionStatus = useMutation({
  mutationFn: async ({ projectId, newStatus }) => {
    await supabase
      .from('projects')
      .update({ status: newStatus })
      .eq('id', projectId)
  }
})
```

**After:**
```typescript
import { useStatusTransition } from '@/hooks/useStatusTransition'

const transitionStatus = useStatusTransition()

// Usage remains the same
await transitionStatus.mutateAsync({
  projectId,
  newStatus,
  notes: 'Optional notes'
})
```

---

### **Step 2: Add @Mention Notifications**

**In AddCommentDialog.tsx:**
```typescript
import { NotificationService } from '@/services/NotificationService'

// After creating comment, parse @mentions
const mentionRegex = /@(\w+(?:\.\w+)*@[\w.-]+)/g
const mentions = commentText.match(mentionRegex)

if (mentions) {
  for (const mention of mentions) {
    const email = mention.substring(1) // Remove @
    
    // Get user by email
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single()
    
    if (user) {
      // Get user's tenant
      const { data: member } = await supabase
        .from('tenant_members')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single()
      
      if (member) {
        await NotificationService.notifyMentionedInComment(
          user.id,
          member.tenant_id,
          projectId,
          busStopId,
          currentUser.name,
          commentText.substring(0, 100)
        )
      }
    }
  }
}
```

---

### **Step 3: Add Task Notifications**

**When creating a task:**
```typescript
import { NotificationService } from '@/services/NotificationService'

// After creating task
await NotificationService.notifyTaskAssigned(
  assignedUserId,
  tenantId,
  projectId,
  taskTitle,
  dueDate,
  priority
)
```

**For overdue tasks (scheduled job):**
```typescript
// In a scheduled Edge Function or cron job
const { data: overdueTasks } = await supabase
  .from('tasks')
  .select('*')
  .lt('due_date', new Date().toISOString())
  .eq('status', 'pending')

for (const task of overdueTasks) {
  const daysOverdue = Math.floor(
    (new Date().getTime() - new Date(task.due_date).getTime()) / (1000 * 60 * 60 * 24)
  )
  
  await NotificationService.notifyTaskOverdue(
    task.assigned_to,
    task.tenant_id,
    task.project_id,
    task.title,
    daysOverdue
  )
}
```

---

### **Step 4: Add Deadline Reminders**

**For survey deadlines (scheduled job):**
```typescript
// In Edge Function or cron job (runs daily)
const { data: invitations } = await supabase
  .from('surveyor_invitations')
  .select('*, projects(id, bus_stop_id)')
  .eq('status', 'pending')

for (const invitation of invitations) {
  const daysRemaining = Math.floor(
    (new Date(invitation.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  )
  
  // Send reminders at 7, 3, and 1 day
  if ([7, 3, 1].includes(daysRemaining)) {
    await NotificationService.notifySurveyDeadlineApproaching(
      invitation.project_id,
      invitation.projects.bus_stop_id,
      daysRemaining,
      invitation.surveyor_email
    )
  }
}
```

---

## 📋 **NOTIFICATION METHODS REFERENCE**

### **Status Changes:**
```typescript
NotificationService.notifyStatusChange(projectId, newStatus, oldStatus, busStopId)
```

### **Milestone 1 (Application):**
```typescript
NotificationService.notifyMayorAuthorizationRequired(mayorUserId, tenantId, projectId, busStopId, submittedBy)
NotificationService.notifyMayorAuthorized(projectId, busStopId, mayorName)
NotificationService.notifyMayorRejected(projectId, busStopId, mayorName, reason)
NotificationService.notifyApplicationSubmitted(projectId, busStopId, councilName, priorityScore)
NotificationService.notifyFacesApproved(projectId, busStopId, priorityScore)
NotificationService.notifyFacesRejected(projectId, busStopId, reason)
```

### **Milestone 2 (Survey):**
```typescript
NotificationService.notifySurveyorInvited(projectId, busStopId, surveyorEmail)
NotificationService.notifySurveyDeadlineApproaching(projectId, busStopId, daysRemaining, surveyorEmail)
NotificationService.notifySurveySubmitted(projectId, busStopId, surveyorEmail)
```

### **Milestone 3 (Planning):**
```typescript
NotificationService.notifyTechnicalPackReady(projectId, busStopId)
NotificationService.notifyArchitectInvited(projectId, busStopId, architectEmail)
NotificationService.notifyPADraftSubmitted(projectId, busStopId, architectEmail)
NotificationService.notifyPAApproved(projectId, busStopId, paReference)
```

### **Milestone 4 (Installation):**
```typescript
NotificationService.notifyInstallationScheduled(projectId, busStopId, scheduledDate, contractorName)
NotificationService.notifyProjectCompleted(projectId, busStopId, durationDays)
```

### **Comments & Tasks:**
```typescript
NotificationService.notifyMentionedInComment(userId, tenantId, projectId, busStopId, commenterName, commentPreview)
NotificationService.notifyTaskAssigned(userId, tenantId, projectId, taskTitle, dueDate, priority)
NotificationService.notifyTaskOverdue(userId, tenantId, projectId, taskTitle, daysOverdue)
```

---

## 🎯 **PRIORITY INTEGRATION ORDER**

### **High Priority (Do First):**
1. ✅ Status changes (useStatusTransition) - **DONE**
2. ⏳ Mayor authorization - **NEXT**
3. ⏳ Faces approvals
4. ⏳ @Mentions

### **Medium Priority:**
5. ⏳ Task assignments
6. ⏳ Survey/Architect invitations
7. ⏳ PA draft submissions

### **Low Priority (Can Wait):**
8. ⏳ Deadline reminders (requires scheduled jobs)
9. ⏳ Task overdue alerts (requires scheduled jobs)

---

## 🧪 **TESTING GUIDE**

### **Manual Testing:**

**1. Test Status Change Notifications:**
```typescript
// In browser console or test file
import { NotificationService } from '@/services/NotificationService'

await NotificationService.notifyStatusChange(
  'project-id-here',
  'SURVEY_COMPLETED',
  'SURVEY_REQUESTED',
  'SLM-001'
)

// Check notification bell for new notification
```

**2. Test Mayor Authorization:**
```typescript
await NotificationService.notifyMayorAuthorizationRequired(
  'mayor-user-id',
  'tenant-id',
  'project-id',
  'SLM-001',
  'John Smith'
)
```

**3. Test @Mention:**
```typescript
await NotificationService.notifyMentionedInComment(
  'user-id',
  'tenant-id',
  'project-id',
  'SLM-001',
  'Jane Doe',
  'This is a test comment preview...'
)
```

### **Verify:**
- ✅ Notification appears in bell dropdown
- ✅ Unread count increases
- ✅ Priority indicator correct
- ✅ Click navigates to correct page
- ✅ Mark as read works
- ✅ Archive works

---

## 📊 **MONITORING**

### **Check Notification Health:**
```sql
-- Count notifications by type
SELECT type, COUNT(*) 
FROM notifications 
GROUP BY type 
ORDER BY COUNT(*) DESC;

-- Count unread notifications per user
SELECT user_id, COUNT(*) 
FROM notifications 
WHERE NOT is_read AND NOT is_archived
GROUP BY user_id;

-- Recent notifications
SELECT * FROM notifications 
ORDER BY created_at DESC 
LIMIT 20;
```

---

## 🚨 **TROUBLESHOOTING**

### **Notifications Not Appearing:**
1. Check RPC functions deployed
2. Check RLS policies
3. Check user is authenticated
4. Check tenant_id matches
5. Check browser console for errors

### **Real-Time Not Working:**
1. Check Supabase subscription active
2. Check network tab for websocket
3. Refresh page to reconnect

### **Wrong Notifications:**
1. Check NotificationService method called
2. Check parameters passed correctly
3. Check project data available

---

## 📈 **PERFORMANCE TIPS**

### **Batch Notifications:**
Use `notifyProjectStakeholders()` instead of multiple `createNotification()` calls:

```typescript
// ❌ Slow - Multiple calls
for (const user of users) {
  await NotificationService.createNotification({...})
}

// ✅ Fast - Single bulk call
await NotificationService.notifyProjectStakeholders({
  project_id: projectId,
  type: 'status_change',
  title: 'Status Updated',
  message: 'Project status changed',
  include_faces: true
})
```

### **Avoid Notification Spam:**
- Don't send notifications for every minor change
- Batch similar notifications
- Use appropriate priority levels
- Set expiration dates for time-sensitive notifications

---

## 🎉 **COMPLETION CRITERIA**

### **Phase 4 Complete When:**
- [x] useStatusTransition hook created
- [ ] All status changes send notifications
- [ ] Mayor authorization notifications working
- [ ] Approval notifications working
- [ ] @Mention notifications working
- [ ] Task notifications working
- [ ] All notifications tested end-to-end

**Estimated Time Remaining:** 2-3 hours

---

## 📝 **NEXT STEPS**

1. **Replace existing status transition calls** with `useStatusTransition`
2. **Add @mention parsing** in AddCommentDialog
3. **Add task notifications** in task creation
4. **Test all notification types**
5. **Create scheduled jobs** for deadline reminders (optional)

---

**Status:** 🟡 Integration in Progress  
**Completion:** 75% (Core ready, integration pending)  
**Blockers:** None  
**ETA:** 2-3 hours to full integration
