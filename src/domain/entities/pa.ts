import { BaseEntity } from './index'

// PA Decision Types
export type PADecisionType = 'approved' | 'rejected' | 'conditional' | 'withdrawn'
export type PAPhase = 'draft' | 'submitted' | 'under_review' | 'decision_pending' | 'approved' | 'rejected' | 'conditional_approval'
export type ConditionType = 'design' | 'technical' | 'environmental' | 'legal' | 'other'
export type ComplianceStatus = 'pending' | 'in_progress' | 'completed' | 'waived'
export type AppealResult = 'upheld' | 'dismissed' | 'modified'

// PA Submission Entity
export interface PASubmission extends BaseEntity {
  project_id: string
  architect_invitation_id?: string

  // PA details
  pa_reference_number?: string
  pa_submission_date?: string
  pa_received_date?: string

  // Status
  status: PAPhase

  // Decision details
  decision_date?: string
  decision_type?: PADecisionType
  decision_notes?: string

  // Conditions for conditional approvals
  conditions?: PACondition[]

  // Appeal information
  appeal_deadline?: string
  appealed_at?: string
  appeal_result?: AppealResult

  // Document references
  decision_notice_document_id?: string
  appeal_document_id?: string
}

// PA Condition Entity
export interface PACondition extends BaseEntity {
  pa_submission_id: string

  condition_number: number
  condition_text: string
  condition_type: ConditionType

  // Compliance tracking
  compliance_status: ComplianceStatus
  compliance_date?: string
  compliance_notes?: string

  // Evidence
  compliance_document_ids?: string[]
}

// PA Submission with Project Details
export interface PASubmissionWithProject extends PASubmission {
  project?: {
    id: string
    bus_stop_id: string
    status: string
    street_name: string
    locality: string
  }
  conditions?: PACondition[]
}

// PA Decision Recording Payload
export interface PARecordDecision {
  project_id: string
  decision_type: PADecisionType
  decision_date?: string
  decision_notes?: string
  decision_document_id?: string
  conditions?: Array<{
    number: number
    text: string
    type: ConditionType
  }>
}

// PA Application Submission Payload
export interface PASubmitApplication {
  project_id: string
  pa_reference_number: string
  submission_date?: string
  document_ids?: string[]
}

// Condition Compliance Update
export interface PAUpdateConditionCompliance {
  condition_id: string
  compliance_status: ComplianceStatus
  compliance_date?: string
  compliance_notes?: string
  compliance_document_ids?: string[]
}

// Appeal Submission
export interface PASubmitAppeal {
  project_id: string
  appeal_document_id: string
  appeal_notes?: string
}

// Appeal Decision Recording
export interface PARecordAppealDecision {
  project_id: string
  appeal_result: AppealResult
  appeal_decision_date?: string
  appeal_notes?: string
}
