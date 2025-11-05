import { supabase } from '@/integrations/supabase/client';
import { UserInvitationService } from '@/services/UserInvitationService';

export interface RegistrationData {
  email: string;
  password: string;
  token: string;
}

export interface RegistrationResult {
  success: boolean;
  user?: any;
  error?: string;
  code?: RegistrationErrorCode;
}

export enum RegistrationErrorCode {
  INVALID_TOKEN = 'INVALID_TOKEN',
  EXPIRED_TOKEN = 'EXPIRED_TOKEN',
  ALREADY_REGISTERED = 'ALREADY_REGISTERED',
  WEAK_PASSWORD = 'WEAK_PASSWORD',
  EMAIL_EXISTS = 'EMAIL_EXISTS',
  DATABASE_ERROR = 'DATABASE_ERROR',
  AUTH_ERROR = 'AUTH_ERROR',
}

export class RegistrationService {
  /**
   * Complete user registration from invitation token
   */
  static async registerUser(registrationData: RegistrationData): Promise<RegistrationResult> {
    const { email, password, token } = registrationData;

    try {
      console.log('🚀 Starting user registration process...');

      // Step 1: Validate invitation token
      console.log('🔍 Validating invitation token...');
      const tokenValidation = await UserInvitationService.validateInvitationToken(token);

      if (!tokenValidation.valid) {
        return {
          success: false,
          error: tokenValidation.error || 'Invalid invitation token',
          code: tokenValidation.error?.includes('expired')
            ? RegistrationErrorCode.EXPIRED_TOKEN
            : RegistrationErrorCode.INVALID_TOKEN,
        };
      }

      const tenantMember = tokenValidation.tenantMember!;
      console.log('✅ Token validated for user:', tenantMember.email);

      // Step 2: Validate email matches token
      if (tenantMember.email !== email) {
        return {
          success: false,
          error: 'Email address does not match invitation',
          code: RegistrationErrorCode.INVALID_TOKEN,
        };
      }

      // Step 3: Check if already registered
      if (tenantMember.invitation_status === 'accepted') {
        return {
          success: false,
          error: 'This invitation has already been used to create an account',
          code: RegistrationErrorCode.ALREADY_REGISTERED,
        };
      }

      // Step 4: Validate password strength
      const passwordValidation = this.validatePassword(password);
      if (!passwordValidation.valid) {
        return {
          success: false,
          error: passwordValidation.error,
          code: RegistrationErrorCode.WEAK_PASSWORD,
        };
      }

      // Step 5: Create user in Supabase Auth
      console.log('👤 Creating user in auth.users...');
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            title: tenantMember.title,
            first_name: tenantMember.first_name,
            last_name: tenantMember.last_name,
          },
        },
      });

      if (authError) {
        console.error('Auth signup error:', authError);

        // Handle specific auth errors
        if (authError.message.includes('already registered')) {
          return {
            success: false,
            error: 'An account with this email already exists',
            code: RegistrationErrorCode.EMAIL_EXISTS,
          };
        }

        return {
          success: false,
          error: `Account creation failed: ${authError.message}`,
          code: RegistrationErrorCode.AUTH_ERROR,
        };
      }

      if (!authData.user) {
        return {
          success: false,
          error: 'Account creation failed - no user data returned',
          code: RegistrationErrorCode.AUTH_ERROR,
        };
      }

      console.log('✅ Auth user created:', authData.user.id);

      // Step 6: Update tenant_members record
      console.log('📝 Updating tenant_members record...');
      const { error: updateError } = await supabase
        .from('tenant_members')
        .update({
          user_id: authData.user.id,
          active: true,
          invitation_status: 'accepted',
          invitation_clicked_at: new Date().toISOString(),
          registration_completed_at: new Date().toISOString(),
        })
        .eq('id', tenantMember.id);

      if (updateError) {
        console.error('Tenant member update error:', updateError);

        // Critical error: auth user created but tenant_members not updated
        // This needs manual intervention
        console.error('CRITICAL: Auth user created but tenant_members update failed!');
        console.error('Manual cleanup may be required for user:', authData.user.id);

        return {
          success: false,
          error: 'Account created but profile setup failed. Please contact support.',
          code: RegistrationErrorCode.DATABASE_ERROR,
        };
      }

      console.log('✅ Tenant member updated successfully');

      // Step 7: Auto-sign in the user
      console.log('🔐 Attempting auto sign-in...');
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        console.warn('Auto sign-in failed:', signInError);
        // Not critical - user can sign in manually on the login page
      } else {
        console.log('✅ User automatically signed in');
      }

      console.log('🎉 Registration process completed successfully!');

      return {
        success: true,
        user: authData.user,
      };

    } catch (error) {
      console.error('Registration service error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Registration failed',
        code: RegistrationErrorCode.DATABASE_ERROR,
      };
    }
  }

  /**
   * Validate password strength
   */
  private static validatePassword(password: string): { valid: boolean; error?: string } {
    if (password.length < 8) {
      return { valid: false, error: 'Password must be at least 8 characters long' };
    }

    if (!/[A-Z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one uppercase letter' };
    }

    if (!/[a-z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one lowercase letter' };
    }

    if (!/\d/.test(password)) {
      return { valid: false, error: 'Password must contain at least one number' };
    }

    return { valid: true };
  }

  /**
   * Check if email is already registered (helper method)
   */
  static async isEmailRegistered(email: string): Promise<boolean> {
    try {
      // Check if user exists in auth.users
      const { data, error } = await supabase.auth.admin.listUsers({
        filter: `email.eq.${email}`,
      });

      if (error) {
        console.error('Error checking email registration:', error);
        return false; // Assume not registered on error
      }

      return data && data.users.length > 0;
    } catch (error) {
      console.error('Error in isEmailRegistered:', error);
      return false;
    }
  }

  /**
   * Get registration statistics (for admin dashboard)
   */
  static async getRegistrationStats(): Promise<{
    totalInvitations: number;
    pendingRegistrations: number;
    completedRegistrations: number;
    expiredInvitations: number;
    averageRegistrationTime: number | null; // in hours
  }> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select('invitation_sent_at, registration_completed_at, invitation_status')
        .not('invitation_sent_at', 'is', null);

      if (error) throw error;

      const stats = {
        totalInvitations: data.length,
        pendingRegistrations: 0,
        completedRegistrations: 0,
        expiredInvitations: 0,
        averageRegistrationTime: null as number | null,
      };

      const registrationTimes: number[] = [];

      data.forEach((member: any) => {
        switch (member.invitation_status) {
          case 'invited':
            stats.pendingRegistrations++;
            break;
          case 'accepted':
            stats.completedRegistrations++;
            if (member.invitation_sent_at && member.registration_completed_at) {
              const sent = new Date(member.invitation_sent_at);
              const completed = new Date(member.registration_completed_at);
              const hours = (completed.getTime() - sent.getTime()) / (1000 * 60 * 60);
              registrationTimes.push(hours);
            }
            break;
          case 'expired':
            stats.expiredInvitations++;
            break;
        }
      });

      if (registrationTimes.length > 0) {
        stats.averageRegistrationTime = registrationTimes.reduce((a, b) => a + b, 0) / registrationTimes.length;
      }

      return stats;
    } catch (error) {
      console.error('Error getting registration stats:', error);
      return {
        totalInvitations: 0,
        pendingRegistrations: 0,
        completedRegistrations: 0,
        expiredInvitations: 0,
        averageRegistrationTime: null,
      };
    }
  }
}
