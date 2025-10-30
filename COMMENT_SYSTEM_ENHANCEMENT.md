# Enhanced Comment & Task System - Strategic Plan

## 🎯 Comment Type Classification

### **Phase 1: Preliminary Review**
1. **ELIGIBILITY_QUESTION** - Council asks Faces about eligibility criteria
2. **ELIGIBILITY_CLARIFICATION** - Faces requests more site information
3. **SITE_PHOTO_REQUEST** - Request for additional site photos
4. **PRIORITY_DISCUSSION** - Discussion about priority classification

### **Phase 2: Survey & Positioning**
5. **SURVEY_ISSUE** - Problems with survey data/measurements
6. **SURVEY_CLARIFICATION** - Questions about survey findings
7. **POSITIONING_FEEDBACK** - Faces provides positioning guidance
8. **POSITIONING_REVISION** - Request for positioning changes
9. **TECHNICAL_QUESTION** - Technical/engineering questions
10. **COMPLIANCE_ISSUE** - PA Malta/Transport Malta compliance concerns

### **Phase 3: Planning Application**
11. **PLANNING_QUESTION** - Questions about PA requirements
12. **PLANNING_OBJECTION** - Issues with planning application
13. **PA_RESPONSE_NEEDED** - PA Malta requested information
14. **DECISION_NOTICE_ISSUE** - Problems with decision notice

### **Phase 4: Installation**
15. **DNO_COORDINATION** - Enemalta/DNO coordination
16. **INSTALLATION_SCHEDULING** - Installation date coordination
17. **SITE_ACCESS** - Site access arrangements
18. **CERTIFICATION_ISSUE** - Certification problems

### **Cross-Phase**
19. **DOCUMENT_REQUEST** - Request for specific documents
20. **DOCUMENT_ISSUE** - Problems with uploaded documents
21. **DEADLINE_EXTENSION** - Request for deadline extension
22. **URGENT_ISSUE** - Critical issue requiring immediate attention
23. **STATUS_QUERY** - Question about current status
24. **GENERAL_NOTE** - General information/note

---

## 🤖 Automated Task Creation Rules

### **Auto-Task Triggers:**

1. **ELIGIBILITY_CLARIFICATION** → Auto-create task for Council
   - Assigned to: Project's Council
   - Due: 3 business days
   - Status: Pending
   - Requires Response: Yes

2. **SITE_PHOTO_REQUEST** → Auto-create task for Council
   - Assigned to: Project's Council
   - Due: 2 business days
   - Auto-attach: Document upload requirement

3. **POSITIONING_REVISION** → Auto-create task for Faces
   - Assigned to: Faces NGO
   - Due: 5 business days
   - Requires Response: Yes

4. **PA_RESPONSE_NEEDED** → Auto-create task for Council
   - Assigned to: Project's Council
   - Due: Based on PA deadline (if provided)
   - Priority: High

5. **DOCUMENT_REQUEST** → Auto-create task
   - Assigned to: Requesting party
   - Due: 3 business days
   - Auto-attach: Document category requirement

6. **URGENT_ISSUE** → Auto-create task
   - Assigned to: Relevant party
   - Due: 24 hours
   - Priority: Critical
   - Auto-notify: All stakeholders

7. **COMPLIANCE_ISSUE** → Auto-create task
   - Assigned to: Responsible party
   - Due: 5 business days
   - Requires Response: Yes
   - Auto-notify: Faces admin

---

## 👥 User Mention System

### **Mentionable Users:**
- `@council` - All Council users on project
- `@faces` - All Faces users
- `@admin` - Faces admin users
- `@surveyor` - Assigned surveyor (if any)
- `@architect` - Assigned architect (if any)
- `@user:email@domain.com` - Specific user by email

### **Mention Behavior:**
- Auto-notify mentioned users
- Highlight mentions in timeline
- Create notification badge
- Email notification (optional)

---

## 🔔 Smart Notifications

### **Notification Rules:**

1. **Status Changes:**
   - Notify: Project owner + Faces admin
   - Type: Status update

2. **Comments on Your Actions:**
   - Notify: User who created the original entry
   - Type: Reply notification

3. **Mentions:**
   - Notify: Mentioned users
   - Type: Direct mention

4. **Task Assignment:**
   - Notify: Assigned tenant's admins
   - Type: Task assignment

5. **Task Due Soon:**
   - Notify: Assigned tenant (24h before due)
   - Type: Reminder

6. **Requires Response:**
   - Notify: Relevant party immediately
   - Type: Action required

---

## 📊 Comment Analytics & Insights

### **Dashboard Metrics:**
1. **Response Time by Comment Type**
2. **Most Common Issues by Phase**
3. **Average Resolution Time**
4. **Pending Tasks by Tenant**
5. **Overdue Tasks Alert**
6. **Communication Bottlenecks**

---

## 🎨 UI Enhancements

### **1. Comment Type Selector**
```
[Comment Type Dropdown]
├─ 📋 Eligibility
│  ├─ Question
│  ├─ Clarification Request
│  └─ Photo Request
├─ 📐 Survey & Positioning
│  ├─ Survey Issue
│  ├─ Positioning Feedback
│  └─ Technical Question
├─ 🏛️ Planning
│  ├─ Planning Question
│  ├─ PA Response Needed
│  └─ Decision Notice Issue
├─ 🔧 Installation
│  ├─ DNO Coordination
│  ├─ Scheduling
│  └─ Site Access
└─ 📄 General
   ├─ Document Request
   ├─ Urgent Issue
   └─ General Note
```

### **2. Smart Templates**
- Pre-filled text based on comment type
- Required fields auto-populated
- Suggested assignees
- Recommended due dates

### **3. Quick Actions**
- "Request Document" → Auto-creates task with document category
- "Request Clarification" → Auto-creates task with 3-day deadline
- "Flag as Urgent" → Escalates and notifies all parties
- "Mark Resolved" → Closes related tasks

### **4. Comment Filters**
- Filter by comment type
- Filter by status (Open/Resolved)
- Filter by assigned user
- Filter by requires response
- Filter by visibility (Internal/External)

---

## 🔄 Workflow Automation

### **Smart Workflows:**

1. **Document Request Flow:**
   ```
   Comment: "Please upload CAD drawings"
   → Auto-detect: DOCUMENT_REQUEST
   → Create task assigned to Council
   → Set document category: survey_cad
   → Due: 3 days
   → When uploaded: Auto-close task
   → Notify requester
   ```

2. **Clarification Flow:**
   ```
   Comment: "Need more info about tree constraints"
   → Auto-detect: SURVEY_CLARIFICATION
   → Create task assigned to Surveyor/Council
   → Requires response: Yes
   → When replied: Notify original commenter
   → Mark as resolved when confirmed
   ```

3. **Urgent Issue Flow:**
   ```
   Comment type: URGENT_ISSUE
   → Auto-notify: All stakeholders
   → Create high-priority task
   → Due: 24 hours
   → Escalate if no response in 12h
   → Send SMS/Email alerts
   ```

---

## 💡 Additional Value-Add Features

### **1. Comment Templates Library**
- Pre-written templates for common scenarios
- Customizable by tenant
- Multi-language support (English/Maltese)

### **2. AI-Powered Suggestions**
- Suggest comment type based on content
- Recommend assignees based on context
- Predict due dates based on historical data
- Auto-detect urgency level

### **3. Integration Points**
- Email integration (reply to comments via email)
- Calendar integration (task due dates)
- Document linking (attach specific documents to comments)
- Status linking (auto-update status when task completed)

### **4. Collaboration Features**
- @mentions with autocomplete
- Emoji reactions to comments
- Mark comment as "Helpful"
- Pin important comments
- Archive resolved discussions

### **5. Reporting & Analytics**
- Communication efficiency report
- Response time by tenant
- Most common issues
- Task completion rate
- Bottleneck identification

### **6. Mobile Optimization**
- Push notifications for mentions/tasks
- Quick reply from mobile
- Voice-to-text for comments
- Photo upload directly from mobile

---

## 🚀 Implementation Priority

### **Phase 1 (High Priority):**
1. ✅ Comment type classification
2. ✅ Auto-task creation for key types
3. ✅ @mention system
4. ✅ Smart notifications

### **Phase 2 (Medium Priority):**
5. Comment templates
6. Quick actions
7. Comment filters
8. Task dashboard

### **Phase 3 (Nice to Have):**
9. AI suggestions
10. Email integration
11. Analytics dashboard
12. Mobile app

---

## 📝 Database Schema Updates Needed

```sql
-- Add comment_type to project_comments
ALTER TABLE project_comments 
  ADD COLUMN comment_type TEXT CHECK (comment_type IN (
    'ELIGIBILITY_QUESTION',
    'ELIGIBILITY_CLARIFICATION',
    'SITE_PHOTO_REQUEST',
    -- ... all types
  ));

-- Add mentions table
CREATE TABLE comment_mentions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_id UUID REFERENCES project_comments(id) ON DELETE CASCADE,
  mentioned_user_id UUID,
  mentioned_tenant_id UUID,
  mentioned_role TEXT, -- 'council', 'faces', 'admin', etc.
  notified_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add comment_reactions table
CREATE TABLE comment_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_id UUID REFERENCES project_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  reaction_type TEXT CHECK (reaction_type IN ('helpful', 'resolved', 'important')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(comment_id, user_id, reaction_type)
);

-- Add auto_task_rules table
CREATE TABLE auto_task_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_type TEXT NOT NULL,
  auto_create_task BOOLEAN DEFAULT false,
  default_assignee_type TEXT, -- 'council', 'faces', 'surveyor'
  default_due_days INTEGER,
  requires_response BOOLEAN DEFAULT false,
  priority TEXT,
  notification_rules JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🎯 Success Metrics

1. **Response Time:** Reduce average response time by 40%
2. **Task Completion:** 95% task completion rate
3. **Communication Clarity:** Reduce back-and-forth by 30%
4. **User Satisfaction:** 4.5+ rating for communication system
5. **Bottleneck Reduction:** Identify and resolve 80% of bottlenecks

---

## 🔐 Security & Privacy

- Internal comments never visible to external parties
- Mentions respect RLS policies
- Task assignments respect tenant permissions
- Audit log for all comment actions
- GDPR-compliant data retention
