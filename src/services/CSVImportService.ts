import { supabase } from '@/integrations/supabase/client';
import { ParsedUserRow } from '@/utils/csvParser';
import { UserValidationService, BatchValidationResult } from '@/services/UserValidationService';
import { RoleMapper } from '@/utils/roleMapper';

export interface ImportResult {
  success: boolean;
  imported: ImportedUser[];
  errors: ImportError[];
  summary: {
    totalRows: number;
    importedCount: number;
    errorCount: number;
    skippedCount: number;
  };
}

export interface ImportedUser {
  email: string;
  firstName: string;
  lastName: string;
  councilName: string;
  role: string;
  functionTitle: string;
  invitationToken: string;
  tenantId: string;
}

export interface ImportError {
  row: ParsedUserRow;
  error: string;
  code: ImportErrorCode;
}

export enum ImportErrorCode {
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  DATABASE_ERROR = 'DATABASE_ERROR',
  DUPLICATE_EMAIL = 'DUPLICATE_EMAIL',
  TENANT_NOT_FOUND = 'TENANT_NOT_FOUND',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface ImportOptions {
  skipValidation?: boolean;
  continueOnError?: boolean;
  batchSize?: number;
}

export class CSVImportService {
  private static readonly DEFAULT_BATCH_SIZE = 10;

  /**
   * Import users from parsed CSV data
   */
  static async importUsers(
    rows: ParsedUserRow[],
    options: ImportOptions = {}
  ): Promise<ImportResult> {
    const {
      skipValidation = false,
      continueOnError = true,
      batchSize = this.DEFAULT_BATCH_SIZE,
    } = options;

    console.log(`🚀 Starting CSV import: ${rows.length} rows`);

    // Validate all rows first (unless skipped)
    let validationResult: BatchValidationResult | null = null;
    if (!skipValidation) {
      console.log('🔍 Validating rows...');
      validationResult = await UserValidationService.validateBatch(rows);

      if (!validationResult.summary.validRows) {
        return {
          success: false,
          imported: [],
          errors: validationResult.results
            .filter(r => !r.isValid)
            .map(r => ({
              row: r.row,
              error: r.errors.map(e => e.message).join('; '),
              code: ImportErrorCode.VALIDATION_FAILED,
            })),
          summary: {
            totalRows: rows.length,
            importedCount: 0,
            errorCount: validationResult.summary.totalErrors,
            skippedCount: validationResult.summary.warningRows,
          },
        };
      }
    }

    // Import valid rows
    console.log('💾 Importing users to database...');
    const importResult = await this.performImport(rows, batchSize, continueOnError);

    console.log(`✅ Import completed: ${importResult.imported.length} imported, ${importResult.errors.length} errors`);

    return {
      success: importResult.errors.length === 0,
      imported: importResult.imported,
      errors: importResult.errors,
      summary: {
        totalRows: rows.length,
        importedCount: importResult.imported.length,
        errorCount: importResult.errors.length,
        skippedCount: rows.length - importResult.imported.length - importResult.errors.length,
      },
    };
  }

  /**
   * Perform the actual database import
   */
  private static async performImport(
    rows: ParsedUserRow[],
    batchSize: number,
    continueOnError: boolean
  ): Promise<{ imported: ImportedUser[]; errors: ImportError[] }> {
    const imported: ImportedUser[] = [];
    const errors: ImportError[] = [];

    // Process in batches to avoid overwhelming the database
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      console.log(`📦 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(rows.length / batchSize)} (${batch.length} rows)`);

      const batchResults = await Promise.allSettled(
        batch.map(row => this.createPendingUser(row))
      );

      // Process results
      batchResults.forEach((result, index) => {
        const row = batch[index];

        if (result.status === 'fulfilled') {
          imported.push(result.value);
        } else {
          const error = result.reason as Error;
          console.error(`❌ Failed to import ${row.email}:`, error.message);

          errors.push({
            row,
            error: error.message,
            code: this.categorizeImportError(error),
          });

          if (!continueOnError) {
            throw error; // Stop on first error
          }
        }
      });
    }

    return { imported, errors };
  }

  /**
   * Create a pending user in tenant_members
   */
  private static async createPendingUser(row: ParsedUserRow): Promise<ImportedUser> {
    // Get tenant ID
    const tenantId = await this.getTenantId(row.councilName);
    if (!tenantId) {
      throw new Error(`Tenant "${row.councilName}" not found`);
    }

    // Map designation to role
    const roleMapping = RoleMapper.mapDesignation(row.designation);

    // Generate invitation token
    const invitationToken = this.generateInvitationToken();

    // Calculate expiry date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .insert({
          tenant_id: tenantId,
          email: row.email,
          title: row.title,
          first_name: row.firstName,
          last_name: row.lastName,
          role: roleMapping.role,
          function_title: roleMapping.functionTitle,
          invitation_status: 'pending',
          invitation_token: invitationToken,
          invitation_sent_at: null, // Will be set when invited
          invitation_expires_at: null, // Will be set when invited
          active: false, // Will be set to true when user registers
        })
        .select()
        .single();

      if (error) {
        // Check for duplicate email
        if (error.code === '23505' && error.message.includes('email')) {
          throw new Error(`Email "${row.email}" already exists`);
        }
        throw new Error(`Database error: ${error.message}`);
      }

      if (!data) {
        throw new Error('No data returned from insert operation');
      }

      return {
        email: row.email,
        firstName: row.firstName,
        lastName: row.lastName,
        councilName: row.councilName,
        role: roleMapping.role,
        functionTitle: roleMapping.functionTitle,
        invitationToken,
        tenantId,
      };
    } catch (error) {
      console.error(`Error creating user ${row.email}:`, error);
      throw error;
    }
  }

  /**
   * Get tenant ID by name
   */
  private static async getTenantId(tenantName: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id')
        .eq('name', tenantName)
        .eq('active', true)
        .limit(1);

      if (error) throw error;

      return data && data.length > 0 ? data[0].id : null;
    } catch (error) {
      console.error(`Error getting tenant ID for "${tenantName}":`, error);
      return null;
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
   * Categorize import errors
   */
  private static categorizeImportError(error: Error): ImportErrorCode {
    const message = error.message.toLowerCase();

    if (message.includes('already exists') || message.includes('duplicate')) {
      return ImportErrorCode.DUPLICATE_EMAIL;
    }

    if (message.includes('tenant') && message.includes('not found')) {
      return ImportErrorCode.TENANT_NOT_FOUND;
    }

    if (message.includes('validation')) {
      return ImportErrorCode.VALIDATION_FAILED;
    }

    if (message.includes('database') || message.includes('insert')) {
      return ImportErrorCode.DATABASE_ERROR;
    }

    return ImportErrorCode.UNKNOWN_ERROR;
  }

  /**
   * Preview import without actually importing
   */
  static async previewImport(rows: ParsedUserRow[]): Promise<{
    validRows: ParsedUserRow[];
    errors: ImportError[];
    summary: {
      totalRows: number;
      validRows: number;
      errorRows: number;
    };
  }> {
    console.log(`🔍 Previewing import: ${rows.length} rows`);

    const validationResult = await UserValidationService.validateBatch(rows);

    const errors: ImportError[] = validationResult.results
      .filter(r => !r.isValid)
      .map(r => ({
        row: r.row,
        error: r.errors.map(e => e.message).join('; '),
        code: ImportErrorCode.VALIDATION_FAILED,
      }));

    const validRows = validationResult.results
      .filter(r => r.isValid)
      .map(r => r.row);

    return {
      validRows,
      errors,
      summary: {
        totalRows: rows.length,
        validRows: validRows.length,
        errorRows: errors.length,
      },
    };
  }
}
