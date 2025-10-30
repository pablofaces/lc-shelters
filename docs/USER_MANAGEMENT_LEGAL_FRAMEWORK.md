# User Management & Legal Framework
## Malta Local Councils - Executive Secretary & Mayor Authorization System

---

## Overview

This document defines the comprehensive user management system, legal framework, and two-factor authorization process for council applications, compliant with Malta's Local Councils Act and GDPR requirements.

---

## 1. Legal Foundation

### 1.1 Malta Local Councils Act
- **Executive Secretary** has legal representation and responsibility for the council
- **Mayor** provides political oversight and authorization
- Applications carry legal implications requiring dual authorization

### 1.2 Rolling Agreement
- Agreement between **Faces NGO** and **Association of Local Councils**
- Individual councils are part of this association
- Each application references this rolling agreement

### 1.3 GDPR Compliance
- Data Processing Agreement (DPA) acceptance required
- Privacy Policy acknowledgment
- Consent management
- Data subject rights (access, erasure, portability)

---

## 2. User Roles & Hierarchy

### 2.1 Role Definitions

#### **Executive Secretary** (Main Admin/Owner)
- **Legal Status:** Primary legal representative of the council
- **Function:** Main administrator with full system access
- **Key Responsibilities:**
  - Submit new applications (exclusive right)
  - Invite and manage users
  - Assign roles
  - Manage council settings
  - Upload documents
  - View audit logs

**Permissions:**
```
✅ Create applications
✅ Submit applications (triggers Mayor authorization)
❌ Authorize own applications (requires Mayor)
✅ Edit applications
✅ Delete applications
✅ Invite users
✅ Manage users
✅ Assign roles
✅ Remove users
✅ Upload documents
✅ Delete documents
✅ View all documents
✅ View financial data
❌ Approve payments (Mayor only)
✅ Manage tenant settings
✅ View audit logs
✅ Create comments & tasks
```

#### **Mayor** (Authorizer)
- **Legal Status:** Political head, provides authorization
- **Function:** Authorizer for new applications
- **Key Responsibilities:**
  - Authorize new applications submitted by Executive Secretary
  - Accept legal disclaimers on behalf of council
  - Approve payments
  - Oversight and visibility

**Permissions:**
```
❌ Create applications
❌ Submit applications
✅ Authorize applications (primary role)
✅ Edit applications
❌ Delete applications
❌ Invite users
❌ Manage users
❌ Assign roles
❌ Remove users
✅ Upload documents
❌ Delete documents
✅ View all documents
✅ View financial data
✅ Approve payments
❌ Manage tenant settings
✅ View audit logs
✅ Create comments & tasks
```

#### **Staff** (Limited Permissions)
- **Function:** Council staff with operational access
- **Key Responsibilities:**
  - Create draft applications
  - Upload documents
  - Manage day-to-day operations
  - Cannot submit applications

**Permissions:**
```
✅ Create applications (drafts)
❌ Submit applications
❌ Authorize applications
✅ Edit applications
❌ Delete applications
❌ Invite users
❌ Manage users
❌ Assign roles
❌ Remove users
✅ Upload documents
❌ Delete documents
✅ View all documents
❌ View financial data
❌ Approve payments
❌ Manage tenant settings
❌ View audit logs
✅ Create comments & tasks
❌ Assign tasks
```

#### **Read Only** (View Access)
- **Function:** Viewing access only
- **Key Responsibilities:**
  - View projects and documents
  - Read comments
  - No editing or management capabilities

**Permissions:**
```
❌ All management functions
✅ View all documents
✅ Create comments (read-only participation)
```

---

## 3. Two-Factor Authorization Workflow

### 3.1 Application Submission Process

```
Step 1: Executive Secretary Creates Application
   ↓
Step 2: Executive Secretary Submits Application
   ↓ (System creates authorization request)
Step 3: Mayor Receives Task/Notification
   ↓
Step 4: Mayor Reviews Application
   ↓
Step 5: Mayor Accepts Legal Disclaimers
   ↓
Step 6: Mayor Authorizes Application
   ↓
Step 7: Application Proceeds to Faces
```

### 3.2 Detailed Flow

#### **Phase 1: Submission (Executive Secretary)**
1. Executive Secretary completes application
2. Clicks "Submit Application"
3. System presents legal disclaimer:
   ```
   LEGAL DISCLAIMER
   
   By submitting this application, [Council Name] requests Faces NGO
   to add this specific site as part of the rolling agreement between
   Faces and the Association of Local Councils, of which this council
   forms part.
   
   Agreement Reference: [REF-NUMBER]
   Agreement Date: [DATE]
   
   This submission carries legal implications and requires authorization
   by the Mayor of [Council Name].
   
   [Optional] Council Resolution Number: _______
   [Optional] Council Resolution Date: _______
   
   ☐ I confirm that I am authorized to submit this application on
      behalf of [Council Name]
   ☐ I acknowledge the legal implications of this submission
   ☐ I confirm this site falls within the scope of the rolling agreement
   
   [Submit for Mayor Authorization]
   ```

4. System records:
   - Who submitted (Executive Secretary)
   - When submitted
   - IP address
   - Submission timestamp
   - Legal disclaimers acknowledged

5. Application status: **"Pending Mayor Authorization"**

#### **Phase 2: Authorization Request (System)**
1. System creates authorization task for Mayor
2. Email notification sent to Mayor:
   ```
   Subject: Application Authorization Required - [Bus Stop ID]
   
   Dear [Mayor Name],
   
   The Executive Secretary has submitted a new bus shelter application
   that requires your authorization.
   
   Application Details:
   - Bus Stop ID: [ID]
   - Location: [Address]
   - Submitted by: [Executive Secretary Name]
   - Submitted on: [Date & Time]
   - Council Resolution: [If provided]
   
   This application references the rolling agreement between Faces NGO
   and the Association of Local Councils.
   
   Please review and authorize this application within 7 days.
   
   [Review & Authorize Application]
   
   Note: Authorization requires acceptance of legal disclaimers on
   behalf of [Council Name].
   ```

3. Task appears in Mayor's task list (High Priority)
4. Application remains in "Pending" status

#### **Phase 3: Authorization (Mayor)**
1. Mayor clicks "Review & Authorize"
2. System displays application summary
3. Mayor reviews all details
4. System presents legal acceptance dialog:
   ```
   MAYOR AUTHORIZATION REQUIRED
   
   Application: [Bus Stop ID] - [Location]
   Submitted by: [Executive Secretary Name]
   Submitted on: [Date & Time]
   
   LEGAL DISCLAIMERS & ACKNOWLEDGMENTS
   
   As Mayor of [Council Name], by authorizing this application you
   confirm and accept the following:
   
   ☐ ROLLING AGREEMENT ACKNOWLEDGMENT
      This application is submitted under the rolling agreement between
      Faces NGO and the Association of Local Councils (Ref: [REF]).
      [Council Name] is a member of this association.
   
   ☐ LEGAL AUTHORITY
      I have the legal authority to authorize this application on
      behalf of [Council Name].
   
   ☐ INDEMNITY CLAUSE
      [Council Name] indemnifies Faces NGO against any claims arising
      from the installation and operation of the bus shelter at this
      location, subject to the terms of the rolling agreement.
   
   ☐ LIABILITY WAIVER
      [Council Name] acknowledges that Faces NGO's liability is limited
      as per the terms of the rolling agreement.
   
   ☐ DATA PROCESSING AGREEMENT
      I confirm that [Council Name] has reviewed and accepts the Data
      Processing Agreement for the handling of personal data related
      to this application.
   
   ☐ ACCURACY CONFIRMATION
      I confirm that the information provided in this application is
      accurate and complete to the best of my knowledge.
   
   Council Resolution Number (Optional): _______
   Council Resolution Date (Optional): _______
   
   Authorization Notes (Optional):
   [Text area for Mayor's notes]
   
   [Authorize Application] [Reject Application]
   ```

5. Mayor accepts all disclaimers
6. Mayor clicks "Authorize Application"
7. System records:
   - Who authorized (Mayor)
   - When authorized
   - IP address
   - Authorization timestamp
   - Legal disclaimers accepted
   - Council resolution (if provided)
   - Authorization notes

8. Application status changes to **"Awaiting Faces Approval"**
9. Notification sent to Executive Secretary
10. Notification sent to Faces NGO

#### **Phase 4: Rejection (Alternative Path)**
If Mayor rejects:
1. Mayor clicks "Reject Application"
2. System prompts for rejection reason (required)
3. Application status: **"Rejected by Mayor"**
4. Notification sent to Executive Secretary
5. Application can be revised and resubmitted

### 3.3 Timeout & Expiry
- Authorization requests expire after **7 days**
- Mayor receives reminder after 5 days
- If expired, Executive Secretary can resubmit
- System tracks all submission attempts

---

## 4. Legal Documents & Disclaimers

### 4.1 Required Legal Documents

#### **Terms of Service**
- Platform usage terms
- User responsibilities
- Service limitations
- Termination conditions

#### **Privacy Policy**
- Data collection practices
- Data usage and sharing
- User rights under GDPR
- Contact information for data protection

#### **Data Processing Agreement (DPA)**
- GDPR-compliant DPA
- Data controller/processor roles
- Data processing purposes
- Security measures
- Data retention periods
- Sub-processor agreements

#### **Rolling Agreement Reference**
- Agreement between Faces and Association of Local Councils
- Agreement reference number
- Agreement date
- Scope of agreement
- Terms and conditions

#### **Indemnity Clause**
```
INDEMNITY

[Council Name] agrees to indemnify and hold harmless Faces NGO, its
officers, directors, employees, and agents from and against any and all
claims, damages, losses, liabilities, costs, and expenses (including
reasonable attorneys' fees) arising out of or relating to:

1. The installation and operation of the bus shelter at the location
   specified in this application;
2. Any inaccuracies or omissions in the information provided in this
   application;
3. Any breach of the terms of the rolling agreement by [Council Name];
4. Any third-party claims related to the bus shelter location.

This indemnity is subject to the limitations and exclusions set forth
in the rolling agreement between Faces NGO and the Association of Local
Councils.
```

#### **Liability Waiver**
```
LIMITATION OF LIABILITY

Faces NGO's liability under this application and the rolling agreement
is limited as follows:

1. Faces NGO shall not be liable for any indirect, incidental, special,
   consequential, or punitive damages;
2. Faces NGO's total liability shall not exceed the value of the bus
   shelter installation;
3. Faces NGO is not liable for delays or failures due to circumstances
   beyond its reasonable control (force majeure);
4. [Council Name] acknowledges that Faces NGO relies on information
   provided by the council and is not liable for decisions based on
   inaccurate information.

This limitation of liability is subject to applicable law and does not
exclude liability that cannot be legally excluded.
```

### 4.2 Document Versioning
- All legal documents are versioned (e.g., v1.0, v1.1)
- Users must accept current version
- System tracks which version user accepted
- Users notified when documents are updated
- Re-acceptance required for major changes

---

## 5. GDPR Compliance

### 5.1 Data Processing Agreement
Required elements:
- Purpose of data processing
- Types of personal data processed
- Categories of data subjects
- Duration of processing
- Security measures
- Data subject rights
- Sub-processor list

### 5.2 Consent Management
Users can manage:
- ✅ **Data Processing Consent** (Required)
- ✅ **Marketing Consent** (Optional)
- ✅ **Third-Party Sharing Consent** (Optional)

### 5.3 Data Subject Rights

#### **Right to Access**
- Users can request copy of their data
- Response within 30 days
- Data provided in machine-readable format

#### **Right to Erasure ("Right to be Forgotten")**
- Users can request data deletion
- Exceptions: Legal obligations, public interest
- Confirmation provided within 30 days

#### **Right to Portability**
- Users can export their data
- Standard format (JSON, CSV)
- Includes all personal data

#### **Right to Rectification**
- Users can correct inaccurate data
- System allows self-service updates

#### **Right to Restrict Processing**
- Users can limit how data is used
- Temporary suspension of processing

#### **Right to Object**
- Users can object to certain processing
- Particularly for marketing purposes

### 5.4 Consent Withdrawal
- Users can withdraw consent at any time
- System records withdrawal date and reason
- Processing stops immediately (except legal obligations)

---

## 6. Audit Trail & Logging

### 6.1 Legally Significant Actions
All legally significant actions are logged:
- ✅ Application submission
- ✅ Application authorization
- ✅ Application rejection
- ✅ Legal document acceptance
- ✅ User role changes
- ✅ User invitation/removal
- ✅ Document uploads/deletions
- ✅ GDPR consent changes
- ✅ Data subject rights exercised

### 6.2 Audit Log Contents
For each action:
- **Who:** User ID, email, role
- **What:** Action type, entity type, entity ID
- **When:** Timestamp (UTC)
- **Where:** IP address, user agent
- **Details:** Before/after state, action details
- **Context:** Project ID, related users
- **Legal:** Is legally significant, retention period

### 6.3 Retention Periods
- **Legally significant logs:** 7 years (Malta requirement)
- **General activity logs:** 2 years
- **GDPR-related logs:** 3 years
- **Financial logs:** 10 years

### 6.4 Audit Log Access
- Executive Secretary: Full access to council logs
- Mayor: Full access to council logs
- Staff: No access
- Read Only: No access
- Faces Admins: Access to all logs (oversight)

---

## 7. User Onboarding Flow

### 7.1 Council Setup (Faces Admin)
1. Faces creates new tenant (Council)
2. Faces enters council details:
   - Council name
   - Council type (Local/Regional)
   - Contact information
   - Rolling agreement reference
3. Faces invites Executive Secretary:
   ```
   Email: [executive.secretary@council.gov.mt]
   Role: Executive Secretary
   Function: Executive Secretary
   Is Primary Admin: Yes
   ```

### 7.2 Executive Secretary Onboarding
1. Executive Secretary receives invitation email
2. Clicks invitation link
3. System presents:
   - Terms of Service
   - Privacy Policy
   - Data Processing Agreement
   - Rolling Agreement Reference
4. Executive Secretary accepts all documents
5. Executive Secretary creates account
6. System records acceptance (IP, timestamp, version)
7. Executive Secretary logs in
8. **Required Next Step:** Invite Mayor

### 7.3 Mayor Invitation (Executive Secretary)
1. Executive Secretary navigates to User Management
2. Clicks "Invite Mayor"
3. Enters Mayor details:
   ```
   Email: [mayor@council.gov.mt]
   Role: Mayor
   Function: Mayor
   ```
4. System sends invitation to Mayor
5. Mayor receives email with invitation link

### 7.4 Mayor Onboarding
1. Mayor clicks invitation link
2. System presents legal documents
3. Mayor accepts all documents
4. Mayor creates account
5. System records acceptance
6. Mayor logs in
7. **System is now ready for use**

### 7.5 Additional Staff (Executive Secretary)
1. Executive Secretary invites staff members
2. Assigns role: Staff or Read Only
3. Specifies function title (e.g., "Planning Officer")
4. Staff receives invitation
5. Staff accepts and creates account

---

## 8. Application Submission UI

### 8.1 Submit Button (Executive Secretary Only)
```tsx
{userRole === 'Executive_Secretary' && (
  <Button
    onClick={handleSubmitApplication}
    disabled={!isApplicationComplete}
  >
    Submit Application for Mayor Authorization
  </Button>
)}
```

### 8.2 Legal Disclaimer Dialog
```tsx
<Dialog open={showLegalDisclaimer}>
  <DialogHeader>
    <DialogTitle>Legal Disclaimer - Application Submission</DialogTitle>
  </DialogHeader>
  <DialogContent>
    <Alert>
      <AlertDescription>
        By submitting this application, {councilName} requests Faces NGO
        to add this specific site as part of the rolling agreement between
        Faces and the Association of Local Councils, of which this council
        forms part.
      </AlertDescription>
    </Alert>
    
    <div className="space-y-4 mt-4">
      <div className="flex items-start gap-2">
        <Checkbox
          checked={disclaimers.authority}
          onCheckedChange={(checked) => 
            setDisclaimers({...disclaimers, authority: checked})
          }
        />
        <Label>
          I confirm that I am authorized to submit this application on
          behalf of {councilName}
        </Label>
      </div>
      
      <div className="flex items-start gap-2">
        <Checkbox
          checked={disclaimers.legalImplications}
          onCheckedChange={(checked) => 
            setDisclaimers({...disclaimers, legalImplications: checked})
          }
        />
        <Label>
          I acknowledge the legal implications of this submission
        </Label>
      </div>
      
      <div className="flex items-start gap-2">
        <Checkbox
          checked={disclaimers.rollingAgreement}
          onCheckedChange={(checked) => 
            setDisclaimers({...disclaimers, rollingAgreement: checked})
          }
        />
        <Label>
          I confirm this site falls within the scope of the rolling agreement
        </Label>
      </div>
      
      <div>
        <Label>Council Resolution Number (Optional)</Label>
        <Input
          value={resolutionNumber}
          onChange={(e) => setResolutionNumber(e.target.value)}
          placeholder="e.g., RES-2024-042"
        />
      </div>
      
      <div>
        <Label>Council Resolution Date (Optional)</Label>
        <Input
          type="date"
          value={resolutionDate}
          onChange={(e) => setResolutionDate(e.target.value)}
        />
      </div>
    </div>
  </DialogContent>
  <DialogFooter>
    <Button variant="ghost" onClick={() => setShowLegalDisclaimer(false)}>
      Cancel
    </Button>
    <Button
      onClick={handleConfirmSubmission}
      disabled={!allDisclaimersAccepted}
    >
      Submit for Mayor Authorization
    </Button>
  </DialogFooter>
</Dialog>
```

### 8.3 Authorization Task (Mayor)
```tsx
<Card className="border-amber-500 bg-amber-50">
  <CardHeader>
    <CardTitle className="flex items-center gap-2">
      <AlertCircle className="h-5 w-5 text-amber-600" />
      Authorization Required
    </CardTitle>
    <CardDescription>
      Application submitted by {executiveSecretaryName} on {submittedDate}
    </CardDescription>
  </CardHeader>
  <CardContent>
    <div className="space-y-3">
      <div>
        <Label>Bus Stop ID</Label>
        <p className="font-medium">{busStopId}</p>
      </div>
      <div>
        <Label>Location</Label>
        <p>{location}</p>
      </div>
      {resolutionNumber && (
        <div>
          <Label>Council Resolution</Label>
          <p>{resolutionNumber} ({resolutionDate})</p>
        </div>
      )}
      <Separator />
      <div className="flex gap-2">
        <Button onClick={handleReviewAuthorization}>
          Review & Authorize
        </Button>
        <Button variant="ghost" onClick={handleReject}>
          Reject
        </Button>
      </div>
    </div>
  </CardContent>
</Card>
```

---

## 9. Security Measures

### 9.1 Authentication
- Email verification required
- Strong password requirements
- Optional: Two-factor authentication (2FA)
- Session management
- Automatic logout after inactivity

### 9.2 Authorization
- Role-based access control (RBAC)
- Permission checks on every action
- Row-level security (RLS) in database
- API endpoint protection

### 9.3 Data Protection
- Encryption at rest
- Encryption in transit (TLS/SSL)
- Secure password hashing (bcrypt)
- IP address logging for audit
- GDPR-compliant data handling

### 9.4 Audit & Monitoring
- Comprehensive audit logging
- Failed login attempt tracking
- Suspicious activity detection
- Regular security audits
- Compliance monitoring

---

## 10. Implementation Checklist

### Phase 1: Database & Types ✅
- [x] Create legal framework types
- [x] Create database tables
- [x] Add RLS policies
- [x] Create audit log system
- [x] Add role to tenant_members

### Phase 2: Backend Services
- [ ] Create LegalService
- [ ] Create AuthorizationService
- [ ] Create AuditLogService
- [ ] Create GDPRService
- [ ] Update ProjectService

### Phase 3: UI Components
- [ ] LegalDisclaimerDialog
- [ ] AuthorizationDialog (Mayor)
- [ ] UserInvitationDialog
- [ ] RoleManagementUI
- [ ] GDPRConsentManager
- [ ] AuditLogViewer

### Phase 4: Workflows
- [ ] Application submission workflow
- [ ] Mayor authorization workflow
- [ ] User invitation workflow
- [ ] GDPR consent workflow
- [ ] Audit logging integration

### Phase 5: Testing & Deployment
- [ ] Unit tests
- [ ] Integration tests
- [ ] E2E tests
- [ ] Legal review
- [ ] GDPR compliance audit
- [ ] Production deployment

---

## 11. Future Enhancements

### 11.1 Delegation
- Mayor can delegate authorization to Deputy Mayor
- Temporary delegation during absence
- Audit trail of delegations

### 11.2 Emergency Procedures
- Emergency contact system
- Bypass procedures (with audit)
- Escalation workflows

### 11.3 Advanced GDPR
- Automated data retention policies
- Data minimization tools
- Privacy impact assessments
- Breach notification system

### 11.4 Enhanced Audit
- Real-time audit dashboards
- Anomaly detection
- Compliance reporting
- Export for external audits

---

## Document Control

- **Document ID:** PBP-USER-LEGAL-001
- **Version:** 1.0
- **Date:** 2024-10-24
- **Status:** Active
- **Review Date:** 2025-10-24
- **Owner:** Technical & Legal Team
