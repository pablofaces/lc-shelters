import { describe, it, expect } from 'vitest'
import { StatusMachine } from './services/StatusMachine'

describe('StatusMachine', () => {
  describe('validateTransition', () => {
    it('should allow valid transitions with correct role', () => {
      // Draft to Eligibility Submitted
      const result1 = StatusMachine.validateTransition('DRAFT', 'ELIGIBILITY_SUBMITTED', 'Admin', true)
      expect(result1.valid).toBe(true)
      
      // Awaiting Faces Approval to Faces Approved
      const result2 = StatusMachine.validateTransition('AWAITING_FACES_APPROVAL', 'FACES_APPROVED', 'Admin', true)
      expect(result2.valid).toBe(true)
      
      // Survey Requested to Survey Completed
      const result3 = StatusMachine.validateTransition('SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'Admin', true)
      expect(result3.valid).toBe(true)
    })

    it('should reject invalid transitions', () => {
      // Cannot go from Draft directly to Complete
      const result1 = StatusMachine.validateTransition('DRAFT', 'COMPLETE', 'Admin', true)
      expect(result1.valid).toBe(false)
      expect(result1.reason).toBeTruthy()
      
      // Cannot go backwards from Installed to Draft
      const result2 = StatusMachine.validateTransition('INSTALLED', 'DRAFT', 'Admin', true)
      expect(result2.valid).toBe(false)
    })

    it('should reject transitions with insufficient permissions', () => {
      // User cannot approve Faces approval (Admin only)
      const result = StatusMachine.validateTransition('AWAITING_FACES_APPROVAL', 'FACES_APPROVED', 'User', true)
      expect(result.valid).toBe(false)
      expect(result.reason).toContain('permissions')
    })

    it('should reject transitions without required documents', () => {
      // Survey completion requires documents
      const result = StatusMachine.validateTransition('SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'Admin', false)
      expect(result.valid).toBe(false)
      expect(result.reason).toContain('documents')
    })
  })

  describe('getNextValidStatuses', () => {
    it('should return all valid next statuses for DRAFT', () => {
      const nextStatuses = StatusMachine.getNextValidStatuses('DRAFT', 'Admin', true)
      
      expect(nextStatuses).toContain('ELIGIBILITY_SUBMITTED')
      expect(nextStatuses.length).toBeGreaterThan(0)
    })

    it('should return valid next statuses for AWAITING_FACES_APPROVAL', () => {
      const nextStatuses = StatusMachine.getNextValidStatuses('AWAITING_FACES_APPROVAL', 'Admin', true)
      
      expect(nextStatuses).toContain('ELIGIBILITY_REVIEW_REQUESTED')
      expect(nextStatuses).toContain('FACES_APPROVED')
      expect(nextStatuses).toContain('FACES_REJECTED')
    })

    it('should return empty array for terminal statuses', () => {
      const completedNext = StatusMachine.getNextValidStatuses('COMPLETE', 'Admin', true)
      
      // Terminal status should have no transitions
      expect(Array.isArray(completedNext)).toBe(true)
      expect(completedNext.length).toBe(0)
    })

    it('should filter by user role', () => {
      // Admin can see all transitions
      const adminStatuses = StatusMachine.getNextValidStatuses('AWAITING_FACES_APPROVAL', 'Admin', true)
      
      // User cannot see Admin-only transitions
      const userStatuses = StatusMachine.getNextValidStatuses('AWAITING_FACES_APPROVAL', 'User', true)
      
      expect(adminStatuses.length).toBeGreaterThan(userStatuses.length)
    })
  })

  describe('isAutomatedTransition', () => {
    it('should identify automated transitions', () => {
      expect(StatusMachine.isAutomatedTransition('SURVEY_RECEIVED')).toBe(true)
      expect(StatusMachine.isAutomatedTransition('INSTALLED')).toBe(true)
    })

    it('should identify manual transitions', () => {
      expect(StatusMachine.isAutomatedTransition('ELIGIBILITY_SUBMITTED')).toBe(false)
      expect(StatusMachine.isAutomatedTransition('FACES_APPROVED')).toBe(false)
    })
  })

  describe('getTransitionRequirements', () => {
    it('should return transition requirements', () => {
      const transition = StatusMachine.getTransitionRequirements('SURVEY_REQUESTED', 'SURVEY_COMPLETED')
      
      expect(transition).toBeTruthy()
      expect(transition?.requiresDocuments).toContain('survey_cad')
      expect(transition?.requiresDocuments).toContain('survey_pdf')
    })

    it('should return null for invalid transitions', () => {
      const transition = StatusMachine.getTransitionRequirements('DRAFT', 'COMPLETE')
      expect(transition).toBeNull()
    })
  })

  describe('getAllStatuses', () => {
    it('should return all possible statuses', () => {
      const statuses = StatusMachine.getAllStatuses()
      
      expect(statuses).toContain('DRAFT')
      expect(statuses).toContain('COMPLETE')
      expect(statuses).toContain('AWAITING_FACES_APPROVAL')
      expect(statuses.length).toBeGreaterThan(10)
    })
  })

  describe('getStatusDisplayName', () => {
    it('should return human-readable status names', () => {
      expect(StatusMachine.getStatusDisplayName('DRAFT')).toBe('Draft')
      expect(StatusMachine.getStatusDisplayName('AWAITING_FACES_APPROVAL')).toBe('Awaiting Faces Approval')
      expect(StatusMachine.getStatusDisplayName('SURVEY_COMPLETED')).toBe('Survey Completed')
    })
  })
})
