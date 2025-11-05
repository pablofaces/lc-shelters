# Tenant Dashboard - Implementation Roadmap

## 🎯 Executive Summary

**Goal:** Transform the basic tenant dashboard into a comprehensive, action-oriented command center that provides real-time visibility into the entire bus shelter application workflow.

**Timeline:** 5 weeks (phased approach)
**Effort:** ~200 hours development + 40 hours design
**Team:** 2 developers + 1 designer + 1 QA

---

## 📋 Phase Breakdown

### **Phase 1: Enhanced Main Dashboard** ⭐ HIGHEST PRIORITY
**Duration:** 1 week (40 hours)
**Goal:** Upgrade main dashboard with actionable insights

#### Components to Build:
1. **WorkflowPipeline.tsx** (8 hours)
   - Visual funnel showing all 8 workflow stages
   - Click-through to stage-specific views
   - Real-time project counts per stage
   - Animated transitions

2. **UrgentActionsPanel.tsx** (6 hours)
   - Red alert widget for critical items
   - Mayor approvals pending
   - Overdue tasks
   - Expiring surveys
   - Missing documents

3. **MyTasksWidget.tsx** (6 hours)
   - User-specific task summary
   - Priority-based sorting
   - Due date indicators
   - Quick actions (start, complete)

4. **ActivityFeed.tsx** (6 hours)
   - Real-time activity stream
   - Filterable by type
   - User avatars
   - Relative timestamps

5. **EnhancedStatsCards.tsx** (6 hours)
   - Status breakdown charts
   - Trend indicators (↑↓)
   - Click-through to filtered views
   - Animated counters

6. **QuickActionsBar.tsx** (4 hours)
   - Prominent CTA buttons
   - Context-aware actions
   - Keyboard shortcuts
   - Icon + label design

7. **Dashboard Integration** (4 hours)
   - Layout composition
   - Responsive grid
   - Loading states
   - Error handling

#### API Endpoints Needed:
- `GET /api/dashboard/stats` - Overall statistics
- `GET /api/dashboard/workflow-pipeline` - Stage counts
- `GET /api/dashboard/urgent-actions` - Alert items
- `GET /api/dashboard/my-tasks` - User tasks (top 5)
- `GET /api/dashboard/activity-feed` - Recent activity (top 10)

#### Success Criteria:
✅ Dashboard loads in <2 seconds
✅ All widgets display real data
✅ Click-through navigation works
✅ Mobile responsive
✅ Real-time updates via polling (30s)

---

### **Phase 2: Workflow Stage Dashboards** ⭐ HIGH PRIORITY
**Duration:** 1 week (40 hours)
**Goal:** Deep-dive views for each workflow stage

#### Components to Build:
1. **WorkflowStageDashboard.tsx** (10 hours)
   - Base component for all stages
   - Stage-specific filtering
   - Status breakdown
   - Bulk actions
   - Export capability

2. **SurveyStageView.tsx** (8 hours)
   - Survey-specific metrics
   - Surveyor contact info
   - Days remaining tracker
   - Resend invite action
   - Extension requests

3. **PAStageView.tsx** (8 hours)
   - PA-specific metrics
   - Architect information
   - PA Malta status
   - Document tracking
   - Amendment requests

4. **InstallStageView.tsx** (6 hours)
   - Installation metrics
   - Installer information
   - Schedule tracking
   - Photo documentation
   - Completion checklist

5. **StageNavigation.tsx** (4 hours)
   - Stage switcher
   - Breadcrumb trail
   - Quick filters
   - Search within stage

6. **Stage Routing** (4 hours)
   - URL structure: `/app/workflow/:stage`
   - Deep linking
   - State management
   - Back navigation

#### API Endpoints Needed:
- `GET /api/workflow/:stage/projects` - Projects in stage
- `GET /api/workflow/:stage/stats` - Stage-specific metrics
- `GET /api/workflow/:stage/actions` - Available actions
- `POST /api/workflow/:stage/bulk-action` - Bulk operations

#### Success Criteria:
✅ All 8 stages have dedicated views
✅ Stage-specific actions work
✅ Filtering and search functional
✅ Bulk actions implemented
✅ Export to CSV/Excel works

---

### **Phase 3: Mayor Approval Dashboard** ⭐ HIGH PRIORITY
**Duration:** 1 week (40 hours)
**Goal:** Streamlined approval workflow for mayors

#### Components to Build:
1. **MayorApprovalDashboard.tsx** (12 hours)
   - Dedicated approval queue
   - Pending applications list
   - One-click approve/reject
   - Batch approval UI
   - Authorization history

2. **ApprovalCard.tsx** (8 hours)
   - Expandable application card
   - Photo preview
   - Key details display
   - Legal compliance checklist
   - Notes textarea

3. **BatchApprovalDialog.tsx** (6 hours)
   - Select multiple applications
   - Bulk approve/reject
   - Confirmation dialog
   - Undo capability
   - Audit logging

4. **ApprovalHistory.tsx** (6 hours)
   - Past decisions table
   - Filter by date/status
   - Export to PDF
   - Decision notes display
   - Timeline view

5. **ApprovalNotifications.tsx** (4 hours)
   - Email notifications
   - In-app alerts
   - Push notifications (future)
   - Reminder system

6. **Authorization Service** (4 hours)
   - Backend integration
   - Status transitions
   - Activity logging
   - Email triggers

#### API Endpoints Needed:
- `GET /api/mayor/pending-approvals` - Approval queue
- `POST /api/mayor/authorize/:id` - Approve application
- `POST /api/mayor/reject/:id` - Reject application
- `POST /api/mayor/batch-authorize` - Bulk approve
- `GET /api/mayor/history` - Authorization history

#### Success Criteria:
✅ Mayor can approve in <30 seconds
✅ Batch approval works for 10+ items
✅ Email notifications sent
✅ History is searchable
✅ Mobile-friendly interface

---

### **Phase 4: Enhanced Sub-Dashboards** ⭐ MEDIUM PRIORITY
**Duration:** 1 week (40 hours)
**Goal:** Improve existing dashboards with new features

#### 4A. Tasks Dashboard Enhancements (16 hours)
1. **TaskCalendar.tsx** (8 hours)
   - Month/week/day views
   - Drag-and-drop rescheduling
   - Color-coded by priority
   - Click to view task details

2. **TaskKanban.tsx** (8 hours)
   - Kanban board layout
   - Drag-and-drop between columns
   - Swimlanes by project
   - WIP limits

#### 4B. Documents Dashboard Enhancements (12 hours)
1. **DocumentTracker.tsx** (6 hours)
   - Document status tracking
   - Version comparison
   - Expiry alerts
   - Missing document alerts

2. **DocumentBulkActions.tsx** (6 hours)
   - Bulk download
   - Bulk delete
   - Bulk categorize
   - Zip archive creation

#### 4C. Analytics Dashboard Enhancements (12 hours)
1. **AnalyticsForecast.tsx** (6 hours)
   - Predictive analytics
   - Completion forecasts
   - Bottleneck identification
   - Trend analysis

2. **AnalyticsExport.tsx** (6 hours)
   - Export to Excel
   - Export to PDF
   - Scheduled reports
   - Custom date ranges

#### API Endpoints Needed:
- `GET /api/tasks/calendar` - Calendar view data
- `PATCH /api/tasks/:id/reschedule` - Update due date
- `GET /api/documents/status-tracker` - Document tracking
- `POST /api/documents/bulk-download` - Zip creation
- `GET /api/analytics/forecast` - Predictive data
- `POST /api/analytics/export` - Report generation

#### Success Criteria:
✅ Calendar view functional
✅ Kanban drag-and-drop works
✅ Document tracking accurate
✅ Bulk operations efficient
✅ Forecasting provides insights
✅ Export formats correct

---

### **Phase 5: Mobile Optimization & Polish** ⭐ MEDIUM PRIORITY
**Duration:** 1 week (40 hours)
**Goal:** Perfect mobile experience and final polish

#### 5A. Mobile Optimization (20 hours)
1. **Responsive Layouts** (8 hours)
   - Mobile-first CSS
   - Touch-optimized controls
   - Collapsible sections
   - Bottom navigation

2. **Mobile Navigation** (6 hours)
   - Hamburger menu
   - Swipe gestures
   - Bottom tab bar
   - Quick actions drawer

3. **Mobile Performance** (6 hours)
   - Image optimization
   - Lazy loading
   - Code splitting
   - Service worker (PWA)

#### 5B. Polish & Refinement (20 hours)
1. **Animations & Transitions** (6 hours)
   - Smooth page transitions
   - Loading skeletons
   - Micro-interactions
   - Success animations

2. **Accessibility** (6 hours)
   - ARIA labels
   - Keyboard navigation
   - Screen reader support
   - Color contrast fixes

3. **Error Handling** (4 hours)
   - Graceful degradation
   - Retry mechanisms
   - Error boundaries
   - User-friendly messages

4. **Testing & QA** (4 hours)
   - Cross-browser testing
   - Device testing
   - Performance testing
   - User acceptance testing

#### Success Criteria:
✅ Works on iOS/Android
✅ Touch gestures smooth
✅ Loads fast on 3G
✅ Passes accessibility audit
✅ Zero critical bugs
✅ User satisfaction >90%

---

## 🛠️ Technical Stack

### Frontend
- **Framework:** React 18 + TypeScript
- **Routing:** React Router v6
- **State:** React Query + Zustand
- **UI:** shadcn/ui + Tailwind CSS
- **Charts:** Recharts or Chart.js
- **Icons:** Lucide React
- **Animations:** Framer Motion

### Backend (API Layer)
- **Runtime:** Node.js + Express
- **Database:** Supabase (PostgreSQL)
- **Real-time:** Supabase Realtime
- **Auth:** Supabase Auth
- **Storage:** Supabase Storage

### DevOps
- **Hosting:** Vercel/Netlify
- **CI/CD:** GitHub Actions
- **Monitoring:** Sentry
- **Analytics:** PostHog/Mixpanel

---

## 📊 Resource Allocation

### Team Structure
```
Developer 1 (Senior):
- Phase 1: Main Dashboard (lead)
- Phase 2: Workflow Stages (lead)
- Phase 5: Performance optimization

Developer 2 (Mid-level):
- Phase 1: Main Dashboard (support)
- Phase 3: Mayor Dashboard (lead)
- Phase 4: Sub-dashboards (lead)

Designer:
- Wireframes (all phases)
- Visual design system
- Component library
- User testing

QA Engineer:
- Test plan creation
- Automated testing
- Manual testing
- Bug tracking
```

### Time Breakdown
```
Week 1: Phase 1 (Main Dashboard)
Week 2: Phase 2 (Workflow Stages)
Week 3: Phase 3 (Mayor Dashboard)
Week 4: Phase 4 (Sub-dashboards)
Week 5: Phase 5 (Mobile & Polish)
```

---

## 🎯 Success Metrics

### User Engagement
- **Dashboard visits:** >80% of daily active users
- **Time on dashboard:** 2-5 minutes average
- **Feature adoption:** >60% use new features within 2 weeks
- **User satisfaction:** >85% positive feedback

### Operational Efficiency
- **Time to approve:** <2 minutes (from 5+ minutes)
- **Task completion rate:** >90% (from 70%)
- **Missed deadlines:** <5% (from 15%)
- **Time-in-stage:** 20% reduction

### Technical Performance
- **Page load:** <2 seconds (95th percentile)
- **Real-time latency:** <500ms
- **Uptime:** 99.9%
- **Error rate:** <0.1%

---

## 🚀 Launch Plan

### Pre-Launch (Week 0)
- [ ] Stakeholder review of designs
- [ ] API contracts finalized
- [ ] Development environment setup
- [ ] Design system documented

### Development (Weeks 1-5)
- [ ] Weekly sprint reviews
- [ ] Continuous integration
- [ ] Automated testing
- [ ] Performance monitoring

### Beta Testing (Week 6)
- [ ] Internal testing (Faces team)
- [ ] Pilot council testing (2-3 councils)
- [ ] Bug fixes and refinements
- [ ] Documentation updates

### Launch (Week 7)
- [ ] Gradual rollout (10% → 50% → 100%)
- [ ] User training sessions
- [ ] Support documentation
- [ ] Monitoring and hotfixes

### Post-Launch (Week 8+)
- [ ] User feedback collection
- [ ] Analytics review
- [ ] Iteration planning
- [ ] Feature requests prioritization

---

## 💰 Cost Estimate

### Development Costs
```
Senior Developer: 40 hours/week × 5 weeks × $100/hr = $20,000
Mid-level Developer: 40 hours/week × 5 weeks × $75/hr = $15,000
Designer: 20 hours/week × 5 weeks × $80/hr = $8,000
QA Engineer: 20 hours/week × 5 weeks × $60/hr = $6,000

Total Development: $49,000
```

### Infrastructure Costs
```
Supabase Pro: $25/month
Vercel Pro: $20/month
Monitoring (Sentry): $26/month
Analytics (PostHog): $0 (free tier)

Total Monthly: $71/month
Total Annual: $852/year
```

### Total Project Cost: ~$50,000

---

## 🎓 Training & Documentation

### User Documentation
1. **Dashboard Overview Guide** - 5 pages
2. **Workflow Stage Guide** - 8 pages (one per stage)
3. **Mayor Approval Guide** - 3 pages
4. **Tasks Management Guide** - 4 pages
5. **Mobile App Guide** - 3 pages

### Video Tutorials
1. Dashboard walkthrough (5 min)
2. Creating an application (3 min)
3. Mayor approval process (2 min)
4. Task management (4 min)
5. Mobile usage (3 min)

### Training Sessions
- Executive Secretaries: 2-hour workshop
- Mayors: 1-hour workshop
- Staff: 1-hour workshop
- Q&A sessions: Weekly for first month

---

## 🔄 Iteration Plan

### Month 1 Post-Launch
- Collect user feedback
- Fix critical bugs
- Monitor performance
- Adjust based on usage patterns

### Month 2-3
- Implement top feature requests
- Optimize slow queries
- Improve mobile experience
- Add keyboard shortcuts

### Month 4-6
- Advanced analytics
- Predictive features
- Integration with external systems
- API for third-party tools

---

## ✅ Decision Points

### Before Starting Development:
1. ✅ Stakeholder approval of designs
2. ✅ Budget approval
3. ✅ Resource allocation confirmed
4. ✅ Success metrics agreed upon

### After Phase 1:
1. User testing results positive?
2. Performance targets met?
3. Continue to Phase 2 or iterate?

### After Phase 3:
1. Mayor feedback positive?
2. Approval workflow efficient?
3. Continue to Phase 4 or iterate?

### Before Launch:
1. All critical bugs fixed?
2. Performance acceptable?
3. Documentation complete?
4. Training materials ready?

---

**Status:** 📋 ROADMAP COMPLETE - READY FOR STAKEHOLDER REVIEW
**Next:** Schedule kickoff meeting and design review
