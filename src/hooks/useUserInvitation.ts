import { useState, useCallback } from 'react';
import { UserInvitationService, InvitationResult, InvitationOptions } from '@/services/UserInvitationService';

export interface UseUserInvitationReturn {
  inviteUser: (tenantMemberId: string, options?: InvitationOptions) => Promise<{
    success: boolean;
    invited?: any;
    error?: any;
  }>;
  inviteBulk: (tenantMemberIds: string[], options?: InvitationOptions) => Promise<InvitationResult>;
  resendInvitation: (tenantMemberId: string, options?: InvitationOptions) => Promise<{
    success: boolean;
    invited?: any;
    error?: any;
  }>;
  cancelInvitation: (tenantMemberId: string) => Promise<{ success: boolean; error?: string }>;
  validateToken: (token: string) => Promise<{
    valid: boolean;
    tenantMember?: any;
    error?: string;
  }>;
  getInvitationStats: () => Promise<{
    pending: number;
    invited: number;
    accepted: number;
    expired: number;
    cancelled: number;
  }>;
  isInviting: boolean;
  progress: {
    current: number;
    total: number;
    percentage: number;
  };
  error: string | null;
  clearError: () => void;
}

export function useUserInvitation(): UseUserInvitationReturn {
  const [isInviting, setIsInviting] = useState(false);
  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    percentage: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const inviteUser = useCallback(async (
    tenantMemberId: string,
    options: InvitationOptions = {}
  ) => {
    setIsInviting(true);
    setError(null);

    try {
      console.log(`🚀 Inviting user: ${tenantMemberId}`);
      const result = await UserInvitationService.inviteUser(tenantMemberId, options);
      console.log(`✅ Invitation ${result.success ? 'successful' : 'failed'}:`, tenantMemberId);

      if (!result.success && result.error) {
        setError(result.error.error);
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown invitation error';
      console.error('❌ Invitation failed:', errorMessage);
      setError(errorMessage);

      return {
        success: false,
        error: {
          tenantMemberId,
          email: 'unknown',
          error: errorMessage,
          code: 'UNKNOWN_ERROR',
        },
      };
    } finally {
      setIsInviting(false);
    }
  }, []);

  const inviteBulk = useCallback(async (
    tenantMemberIds: string[],
    options: InvitationOptions = {}
  ): Promise<InvitationResult> => {
    setIsInviting(true);
    setError(null);
    setProgress({ current: 0, total: tenantMemberIds.length, percentage: 0 });

    try {
      console.log(`🚀 Starting bulk invitation: ${tenantMemberIds.length} users`);
      const result = await UserInvitationService.inviteBulk(tenantMemberIds, options);
      console.log(`✅ Bulk invitation completed: ${result.summary.invitedCount} invited, ${result.summary.errorCount} errors`);

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown bulk invitation error';
      console.error('❌ Bulk invitation failed:', errorMessage);
      setError(errorMessage);

      return {
        success: false,
        invited: [],
        errors: [{
          tenantMemberId: 'bulk',
          email: 'unknown',
          error: errorMessage,
          code: 'UNKNOWN_ERROR',
        }],
        summary: {
          totalRequested: tenantMemberIds.length,
          invitedCount: 0,
          errorCount: 1,
          alreadyInvitedCount: 0,
        },
      };
    } finally {
      setIsInviting(false);
      setProgress({ current: 0, total: 0, percentage: 0 });
    }
  }, []);

  const resendInvitation = useCallback(async (
    tenantMemberId: string,
    options: InvitationOptions = {}
  ) => {
    return inviteUser(tenantMemberId, { ...options, resendExisting: true });
  }, [inviteUser]);

  const cancelInvitation = useCallback(async (tenantMemberId: string) => {
    try {
      console.log(`🚫 Cancelling invitation: ${tenantMemberId}`);
      const result = await UserInvitationService.cancelInvitation(tenantMemberId);
      console.log(`✅ Cancellation ${result.success ? 'successful' : 'failed'}:`, tenantMemberId);

      if (!result.success && result.error) {
        setError(result.error);
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown cancellation error';
      console.error('❌ Cancellation failed:', errorMessage);
      setError(errorMessage);

      return {
        success: false,
        error: errorMessage,
      };
    }
  }, []);

  const validateToken = useCallback(async (token: string) => {
    try {
      return await UserInvitationService.validateInvitationToken(token);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Token validation failed';
      console.error('❌ Token validation error:', errorMessage);
      setError(errorMessage);

      return {
        valid: false,
        error: errorMessage,
      };
    }
  }, []);

  const getInvitationStats = useCallback(async () => {
    try {
      return await UserInvitationService.getInvitationStats();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get invitation stats';
      console.error('❌ Stats error:', errorMessage);
      setError(errorMessage);

      return {
        pending: 0,
        invited: 0,
        accepted: 0,
        expired: 0,
        cancelled: 0,
      };
    }
  }, []);

  return {
    inviteUser,
    inviteBulk,
    resendInvitation,
    cancelInvitation,
    validateToken,
    getInvitationStats,
    isInviting,
    progress,
    error,
    clearError,
  };
}
