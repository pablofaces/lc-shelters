import React, { useState, useEffect } from 'react';
import { CSRFProtection } from '@/lib/security/CSRFProtection';
import { ValidationMiddleware } from '@/lib/validation/ValidationMiddleware';

interface SecurityAwareFormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode;
  onSecureSubmit?: (data: FormData, csrfToken: string) => Promise<void>;
  enableCSRF?: boolean;
  validationSchema?: string;
}

export function SecurityAwareForm({ 
  children, 
  onSecureSubmit, 
  onSubmit,
  enableCSRF = true,
  validationSchema,
  ...props 
}: SecurityAwareFormProps) {
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (enableCSRF) {
      const token = CSRFProtection.generateToken();
      setCsrfToken(token);
    }
  }, [enableCSRF]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      
      // CSRF validation
      if (enableCSRF && csrfToken) {
        const isValidCSRF = CSRFProtection.validateToken(csrfToken);
        if (!isValidCSRF) {
          throw new Error('Security validation failed. Please refresh and try again.');
        }
        formData.append('_csrf', csrfToken);
      }

      // Input validation
      if (validationSchema) {
        const formObject = Object.fromEntries(formData.entries());
        const validationResult = await ValidationMiddleware.validateInput(formObject, validationSchema);
        if (!validationResult.valid) {
          throw new Error(validationResult.errors?.join(', ') || 'Validation failed');
        }
      }

      // Call secure submit handler
      if (onSecureSubmit) {
        await onSecureSubmit(formData, csrfToken);
      } else if (onSubmit) {
        onSubmit(event);
      }

      // Generate new CSRF token for next submission
      if (enableCSRF) {
        const newToken = CSRFProtection.generateToken();
        setCsrfToken(newToken);
      }
    } catch (error) {
      console.error('Form submission error:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form {...props} onSubmit={handleSubmit} data-security-enabled="true">
      {enableCSRF && (
        <input type="hidden" name="_csrf" value={csrfToken} />
      )}
      {children}
    </form>
  );
}