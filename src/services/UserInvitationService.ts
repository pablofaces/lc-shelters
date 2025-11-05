import { supabase } from '@/integrations/supabase/client';
import { EmailService } from '@/services/EmailService';

export interface InvitationResult {
  success: boolean;
  invited: InvitedUser[];
  errors: InvitationError[];
  summary: {
    totalRequested: number;
    invitedCount: number;
    errorCount: number;
    alreadyInvitedCount: number;
  };
}

export interface InvitedUser {
  tenantMemberId: string;
  email: string;
  firstName: string;
  lastName: string;
  invitationToken: string;
  expiresAt: string;
}

export interface InvitationError {
  tenantMemberId: string;
  email: string;
  error: string;
  code: InvitationErrorCode;
}

export enum InvitationErrorCode {
  ALREADY_INVITED = 'ALREADY_INVITED',
  ALREADY_REGISTERED = 'ALREADY_REGISTERED',
  EMAIL_SEND_FAILED = 'EMAIL_SEND_FAILED',
  DATABASE_ERROR = 'DATABASE_ERROR',
  TOKEN_GENERATION_FAILED = 'TOKEN_GENERATION_FAILED',
}

export interface InvitationOptions {
  expiryDays?: number;
  resendExisting?: boolean;
  skipEmail?: boolean; // For testing
}

/**
 * Service for managing user invitations
 * Updated: 2025-11-03
 */
export class UserInvitationService {
  private static readonly DEFAULT_EXPIRY_DAYS = 7;

  /**
   * Invite a single user
   */
  static async inviteUser(
    tenantMemberId: string,
    options: InvitationOptions = {}
  ): Promise<{ success: boolean; invited?: InvitedUser; error?: InvitationError }> {
    try {
      const result = await this.inviteBulk([tenantMemberId], options);

      if (result.errors.length > 0) {
        return {
          success: false,
          error: result.errors[0],
        };
      }

      return {
        success: true,
        invited: result.invited[0],
      };
    } catch (error) {
      console.error(`Error inviting user ${tenantMemberId}:`, error);
      return {
        success: false,
        error: {
          tenantMemberId,
          email: 'unknown',
          error: error instanceof Error ? error.message : 'Unknown error',
          code: InvitationErrorCode.DATABASE_ERROR,
        },
      };
    }
  }

  /**
   * Invite multiple users (bulk operation)
   */
  static async inviteBulk(
    tenantMemberIds: string[],
    options: InvitationOptions = {}
  ): Promise<InvitationResult> {
    const {
      expiryDays = this.DEFAULT_EXPIRY_DAYS,
      resendExisting = false,
      skipEmail = false,
    } = options;

    console.log(`🚀 Starting bulk invitation: ${tenantMemberIds.length} users`);

    const invited: InvitedUser[] = [];
    const errors: InvitationError[] = [];
    let alreadyInvitedCount = 0;

    // Process each user
    for (const tenantMemberId of tenantMemberIds) {
      try {
        const result = await this.processInvitation(
          tenantMemberId,
          expiryDays,
          resendExisting,
          skipEmail
        );

        if (result.success) {
          invited.push(result.invited!);
        } else if (result.error?.code === InvitationErrorCode.ALREADY_INVITED) {
          alreadyInvitedCount++;
          if (!resendExisting) {
            // Don't treat as error if not re-inviting
            continue;
          }
        } else {
          errors.push(result.error!);
        }
      } catch (error) {
        console.error(`Error processing invitation for ${tenantMemberId}:`, error);
        errors.push({
          tenantMemberId,
          email: 'unknown',
          error: error instanceof Error ? error.message : 'Unknown error',
          code: InvitationErrorCode.DATABASE_ERROR,
        });
      }
    }

    console.log(`✅ Bulk invitation completed: ${invited.length} invited, ${errors.length} errors, ${alreadyInvitedCount} already invited`);

    return {
      success: errors.length === 0,
      invited,
      errors,
      summary: {
        totalRequested: tenantMemberIds.length,
        invitedCount: invited.length,
        errorCount: errors.length,
        alreadyInvitedCount,
      },
    };
  }

  /**
   * Process invitation for a single user
   */
  private static async processInvitation(
    tenantMemberId: string,
    expiryDays: number,
    resendExisting: boolean,
    skipEmail: boolean
  ): Promise<{ success: boolean; invited?: InvitedUser; error?: InvitationError }> {
    // Get user details with tenant information
    const { data: user, error: fetchError } = await supabase
      .from('tenant_members')
      .select(`
        email, 
        title, 
        first_name, 
        last_name, 
        invitation_status, 
        invitation_token, 
        invitation_expires_at,
        tenant_id,
        role,
        function_title,
        tenant:tenants!tenant_members_tenant_id_fkey(name)
      `)
      .eq('id', tenantMemberId)
      .single();

    if (fetchError || !user) {
      return {
        success: false,
        error: {
          tenantMemberId,
          email: 'unknown',
          error: `User not found: ${fetchError?.message || 'Unknown error'}`,
          code: InvitationErrorCode.DATABASE_ERROR,
        },
      };
    }

    // Check if already invited
    if (user.invitation_status === 'invited' && !resendExisting) {
      return {
        success: false,
        error: {
          tenantMemberId,
          email: user.email,
          error: 'User already invited',
          code: InvitationErrorCode.ALREADY_INVITED,
        },
      };
    }

    // Check if already registered
    if (user.invitation_status === 'accepted') {
      return {
        success: false,
        error: {
          tenantMemberId,
          email: user.email,
          error: 'User already registered',
          code: InvitationErrorCode.ALREADY_REGISTERED,
        },
      };
    }

    // Generate invitation token
    const invitationToken = this.generateInvitationToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    // Update user record
    const { error: updateError } = await supabase
      .from('tenant_members')
      .update({
        invitation_status: 'invited',
        invitation_token: invitationToken,
        invitation_sent_at: new Date().toISOString(),
        invitation_expires_at: expiresAt.toISOString(),
      })
      .eq('id', tenantMemberId);

    if (updateError) {
      return {
        success: false,
        error: {
          tenantMemberId,
          email: user.email,
          error: `Failed to update invitation: ${updateError.message}`,
          code: InvitationErrorCode.DATABASE_ERROR,
        },
      };
    }

    // Send invitation email (unless skipped)
    if (!skipEmail) {
      try {
        const emailResult = await EmailService.sendUserInvitation({
          email: user.email,
          title: user.title,
          firstName: user.first_name,
          lastName: user.last_name,
          designation: user.function_title || user.role || 'Member',
          councilName: (user.tenant as any)?.name || 'Your Council',
          invitationUrl: `${window.location.origin}/register?token=${invitationToken}`,
          expiryDate: expiresAt.toLocaleDateString('en-GB'),
        });

        if (!emailResult.success) {
          // Log the error but don't fail the invitation
          console.error(`Failed to send invitation email to ${user.email}:`, emailResult.error);
        }
      } catch (emailError) {
        console.error(`Email service error for ${user.email}:`, emailError);
        // Continue anyway - invitation is still valid
      }
    }

    return {
      success: true,
      invited: {
        tenantMemberId,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        invitationToken,
        expiresAt: expiresAt.toISOString(),
      },
    };
  }

  /**
   * Resend invitation to a user
   */
  static async resendInvitation(
    tenantMemberId: string,
    options: InvitationOptions = {}
  ): Promise<{ success: boolean; invited?: InvitedUser; error?: InvitationError }> {
    return this.inviteUser(tenantMemberId, { ...options, resendExisting: true });
  }

  /**
   * Cancel invitation
   */
  static async cancelInvitation(tenantMemberId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('tenant_members')
        .update({
          invitation_status: 'cancelled',
          invitation_token: null,
          invitation_expires_at: null,
        })
        .eq('id', tenantMemberId)
        .eq('invitation_status', 'invited'); // Only cancel if currently invited

      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return { success: true };
    } catch (error) {
      console.error(`Error cancelling invitation for ${tenantMemberId}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Validate invitation token
   */
  static async validateInvitationToken(token: string): Promise<{
    valid: boolean;
    tenantMember?: any;
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select('*')
        .eq('invitation_token', token)
        .eq('invitation_status', 'invited')
        .gt('invitation_expires_at', new Date().toISOString())
        .single();

      if (error || !data) {
        return {
          valid: false,
          error: 'Invalid or expired invitation token',
        };
      }

      // Fetch tenant name separately
      console.log('🔍 Fetching tenant for tenant_id:', data.tenant_id);
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select('name')
        .eq('id', data.tenant_id)
        .single();

      console.log('🏛️ Tenant query result:', { tenantData, tenantError });

      // Add council_name to the data for easy access
      const tenantMemberWithCouncil = {
        ...data,
        council_name: tenantData?.name || 'Your Council'
      };
      
      console.log('✅ Final council_name:', tenantMemberWithCouncil.council_name);

      return {
        valid: true,
        tenantMember: tenantMemberWithCouncil,
      };
    } catch (error) {
      console.error('Error validating invitation token:', error);
      return {
        valid: false,
        error: 'Token validation failed',
      };
    }
  }

  /**
   * Generate a secure invitation token
   */
  private static generateInvitationToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Get invitation statistics for admin dashboard
   */
  static async getInvitationStats(): Promise<{
    pending: number;
    invited: number;
    accepted: number;
    expired: number;
    cancelled: number;
  }> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select('invitation_status')
        .not('invitation_status', 'is', null);

      if (error) throw error;

      const stats = {
        pending: 0,
        invited: 0,
        accepted: 0,
        expired: 0,
        cancelled: 0,
      };

      data.forEach((row: any) => {
        const status = row.invitation_status;
        if (stats.hasOwnProperty(status)) {
          stats[status as keyof typeof stats]++;
        }
      });

      return stats;
    } catch (error) {
      console.error('Error getting invitation stats:', error);
      return {
        pending: 0,
        invited: 0,
        accepted: 0,
        expired: 0,
        cancelled: 0,
      };
    }
  }
}
