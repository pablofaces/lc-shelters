import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useUserInvitation } from '@/hooks/useUserInvitation';
import { supabase } from '@/integrations/supabase/client';
import { UserIcon, LockIcon, CheckCircleIcon, AlertCircleIcon, LoaderIcon } from 'lucide-react';

export default function UserRegistration() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [tenantMember, setTenantMember] = useState<any>(null);

  const { validateToken } = useUserInvitation();

  // Validate token on page load
  useEffect(() => {
    const validateInvitationToken = async () => {
      if (!token) {
        setTokenValid(false);
        setValidationError('No invitation token provided');
        return;
      }

      try {
        const result = await validateToken(token);
        console.log('🔍 Token validation result:', result);
        console.log('🏛️ Council name:', result.tenantMember?.council_name);
        setTokenValid(result.valid);

        if (result.valid && result.tenantMember) {
          setTenantMember(result.tenantMember);
        } else {
          setValidationError(result.error || 'Invalid or expired invitation token');
        }
      } catch (error) {
        console.error('Token validation error:', error);
        setTokenValid(false);
        setValidationError('Failed to validate invitation token');
      }
    };

    validateInvitationToken();
  }, [token, validateToken]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setValidationError(null); // Clear validation error on input change
  };

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/\d/.test(password)) {
      return 'Password must contain at least one number';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!tokenValid || !tenantMember) {
      setValidationError('Invalid invitation token');
      return;
    }

    // Validate passwords
    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setValidationError(passwordError);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);

    try {
      console.log('🚀 Creating user account...');

      // Create user in auth.users
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: tenantMember.email,
        password: formData.password,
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
        throw new Error(authError.message);
      }

      if (!authData.user) {
        throw new Error('Failed to create user account');
      }

      console.log('✅ Auth user created:', authData.user.id);

      // Update tenant_members record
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
        // Note: User was created but tenant_members update failed
        // This is a critical error that should be handled
        throw new Error('Account created but profile update failed. Please contact support.');
      }

      console.log('✅ Tenant member updated successfully');

      // Auto-sign in the user
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: tenantMember.email,
        password: formData.password,
      });

      if (signInError) {
        console.error('Auto sign-in error:', signInError);
        // Not critical - user can sign in manually
        console.warn('Auto sign-in failed, user will need to sign in manually');
      } else {
        console.log('✅ User automatically signed in');
      }

      // Redirect to dashboard
      console.log('🎉 Registration complete! Redirecting to dashboard...');
      navigate('/app', { replace: true });

    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      setValidationError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state while validating token
  if (tokenValid === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <LoaderIcon className="h-8 w-8 animate-spin text-blue-600 mb-4" />
            <h2 className="text-lg font-semibold mb-2">Validating Invitation</h2>
            <p className="text-muted-foreground text-center">
              Please wait while we validate your invitation token...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Invalid token
  if (!tokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircleIcon className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <CardTitle className="text-red-600">Invalid Invitation</CardTitle>
            <CardDescription>
              {validationError || 'This invitation link is invalid or has expired.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-muted-foreground mb-4">
              Please contact your council administrator to request a new invitation.
            </p>
            <Button onClick={() => navigate('/')} variant="secondary">
              Go to Homepage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
            <UserIcon className="h-6 w-6 text-blue-600" />
          </div>
          <CardTitle>Welcome to Faces!</CardTitle>
          <CardDescription>
            Complete your account setup to join the Bus Shelter Management System
          </CardDescription>
        </CardHeader>

        <CardContent>
          {/* User Information Display */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-medium text-blue-900 mb-2">Account Details</h3>
            <div className="space-y-1 text-sm text-blue-800">
              <p><strong>Name:</strong> {tenantMember.title} {tenantMember.first_name} {tenantMember.last_name}</p>
              <p><strong>Email:</strong> {tenantMember.email}</p>
              <p><strong>Organization:</strong> {tenantMember.council_name || 'Your Council'}</p>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="password" className="flex items-center gap-2">
                <LockIcon className="h-4 w-4" />
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter your password"
                required
                disabled={isSubmitting}
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Must be at least 8 characters with uppercase, lowercase, and numbers
              </p>
            </div>

            <div>
              <Label htmlFor="confirmPassword" className="flex items-center gap-2">
                <LockIcon className="h-4 w-4" />
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                placeholder="Confirm your password"
                required
                disabled={isSubmitting}
                className="mt-1"
              />
            </div>

            {/* Error Alert */}
            {validationError && (
              <Alert>
                <AlertCircleIcon className="h-4 w-4" />
                <AlertDescription>{validationError}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <LoaderIcon className="h-4 w-4 animate-spin mr-2" />
                  Creating Account...
                </>
              ) : (
                <>
                  <CheckCircleIcon className="h-4 w-4 mr-2" />
                  Create My Account
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground">
              By creating an account, you agree to the Terms of Service and Privacy Policy.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
