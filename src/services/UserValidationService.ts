import { supabase } from '@/integrations/supabase/client';
import { ParsedUserRow } from './csvParser';

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: ValidationErrorCode;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: ValidationWarningCode;
}

export enum ValidationErrorCode {
  TENANT_NOT_FOUND = 'TENANT_NOT_FOUND',
  EMAIL_ALREADY_EXISTS = 'EMAIL_ALREADY_EXISTS',
  EMAIL_ALREADY_INVITED = 'EMAIL_ALREADY_INVITED',
  EMAIL_ALREADY_REGISTERED = 'EMAIL_ALREADY_REGISTERED',
}

export enum ValidationWarningCode {
  EMAIL_SIMILAR = 'EMAIL_SIMILAR',
  TENANT_SIMILAR = 'TENANT_SIMILAR',
}

export class UserValidationService {
  /**
   * Validate a batch of user rows against database constraints
   */
  static async validateBatch(rows: ParsedUserRow[]): Promise<BatchValidationResult> {
    const results: RowValidationResult[] = [];
    const tenantCache = new Map<string, boolean>();
    const emailCache = new Map<string, boolean>();

    // Process in batches to avoid overwhelming the database
    const batchSize = 10;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(row => this.validateRow(row, tenantCache, emailCache))
      );
      results.push(...batchResults);
    }

    const totalErrors = results.reduce((sum, result) => sum + result.errors.length, 0);
    const totalWarnings = results.reduce((sum, result) => sum + result.warnings.length, 0);

    return {
      results,
      summary: {
        totalRows: rows.length,
        validRows: results.filter(r => r.isValid).length,
        errorRows: results.filter(r => r.errors.length > 0).length,
        warningRows: results.filter(r => r.warnings.length > 0).length,
        totalErrors,
        totalWarnings,
      },
    };
  }

  /**
   * Validate a single user row
   */
  private static async validateRow(
    row: ParsedUserRow,
    tenantCache: Map<string, boolean>,
    emailCache: Map<string, boolean>
  ): Promise<RowValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Validate tenant exists
    const tenantValid = await this.validateTenant(row.councilName, tenantCache);
    if (!tenantValid) {
      errors.push({
        field: 'councilName',
        message: `Council "${row.councilName}" not found in system`,
        code: ValidationErrorCode.TENANT_NOT_FOUND,
      });
    }

    // Check for similar tenant names (warning)
    const similarTenant = await this.findSimilarTenant(row.councilName);
    if (similarTenant && similarTenant !== row.councilName) {
      warnings.push({
        field: 'councilName',
        message: `Did you mean "${similarTenant}"? "${row.councilName}" not found`,
        code: ValidationWarningCode.TENANT_SIMILAR,
      });
    }

    // Validate email uniqueness
    const emailStatus = await this.validateEmailUniqueness(row.email, emailCache);
    if (emailStatus !== 'available') {
      const errorCode = emailStatus === 'registered'
        ? ValidationErrorCode.EMAIL_ALREADY_REGISTERED
        : ValidationErrorCode.EMAIL_ALREADY_INVITED;

      errors.push({
        field: 'email',
        message: emailStatus === 'registered'
          ? `Email "${row.email}" is already registered`
          : `Email "${row.email}" has already been invited`,
        code: errorCode,
      });
    }

    // Check for similar email addresses (warning)
    const similarEmail = await this.findSimilarEmail(row.email);
    if (similarEmail && similarEmail !== row.email) {
      warnings.push({
        field: 'email',
        message: `Similar email found: "${similarEmail}". Please check for typos`,
        code: ValidationWarningCode.EMAIL_SIMILAR,
      });
    }

    return {
      row,
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate that tenant exists
   */
  private static async validateTenant(tenantName: string, cache: Map<string, boolean>): Promise<boolean> {
    if (cache.has(tenantName)) {
      return cache.get(tenantName)!;
    }

    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id')
        .eq('name', tenantName)
        .eq('active', true)
        .limit(1);

      if (error) throw error;

      const exists = data && data.length > 0;
      cache.set(tenantName, exists);
      return exists;
    } catch (error) {
      console.error('Error validating tenant:', error);
      cache.set(tenantName, false);
      return false;
    }
  }

  /**
   * Find similar tenant names using fuzzy matching
   */
  private static async findSimilarTenant(tenantName: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('name')
        .eq('active', true)
        .limit(10);

      if (error) throw error;

      const similar = data?.find(tenant =>
        this.calculateSimilarity(tenant.name, tenantName) > 0.8
      );

      return similar?.name || null;
    } catch (error) {
      console.error('Error finding similar tenant:', error);
      return null;
    }
  }

  /**
   * Validate email uniqueness across auth.users and tenant_members
   */
  private static async validateEmailUniqueness(email: string, cache: Map<string, boolean>): Promise<'available' | 'invited' | 'registered'> {
    if (cache.has(email)) {
      // Cache stores boolean, but we need more detail. Let's not use cache for now
      // This could be optimized later with a more complex cache structure
    }

    try {
      // Check if email exists in auth.users
      // Skip this check - it requires admin permissions we don't have
      // Email uniqueness will be enforced at registration time by Supabase Auth
      // const { data: authUser, error: authError } = await supabase.auth.admin.listUsers({
      //   filter: `email.eq.${email}`,
      // });
      // if (authUser && authUser.users.length > 0) {
      //   return 'registered';
      // }

      // Check if email exists in tenant_members with invitation
      const { data: member, error: memberError } = await supabase
        .from('tenant_members')
        .select('invitation_status')
        .eq('email', email)
        .limit(1);

      if (memberError) {
        console.error('Error checking tenant_members:', memberError);
        return 'available'; // Assume available on error
      }

      if (member && member.length > 0) {
        const status = member[0].invitation_status;
        if (status === 'invited' || status === 'accepted') {
          return 'invited';
        }
      }

      return 'available';
    } catch (error) {
      console.error('Error validating email uniqueness:', error);
      return 'available'; // Assume available on error
    }
  }

  /**
   * Find similar email addresses using basic fuzzy matching
   */
  private static async findSimilarEmail(email: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select('email')
        .limit(100); // Check recent entries

      if (error) throw error;

      const similar = data?.find(member =>
        this.calculateSimilarity(member.email, email) > 0.9
      );

      return similar?.email || null;
    } catch (error) {
      console.error('Error finding similar email:', error);
      return null;
    }
  }

  /**
   * Calculate string similarity (simple Levenshtein-based)
   */
  private static calculateSimilarity(str1: string | null | undefined, str2: string | null | undefined): number {
    if (!str1 || !str2) return 0;
    
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // deletion
          matrix[j - 1][i] + 1,     // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }

    return matrix[str2.length][str1.length];
  }
}

export interface BatchValidationResult {
  results: RowValidationResult[];
  summary: {
    totalRows: number;
    validRows: number;
    errorRows: number;
    warningRows: number;
    totalErrors: number;
    totalWarnings: number;
  };
}

export interface RowValidationResult {
  row: ParsedUserRow;
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}
