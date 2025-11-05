import { useState, useCallback } from 'react';
import { CSVImportService, ImportResult, ImportOptions } from '@/services/CSVImportService';
import { ParsedUserRow } from '@/utils/csvParser';

export interface UseCSVImportReturn {
  importUsers: (rows: ParsedUserRow[], options?: ImportOptions) => Promise<ImportResult>;
  previewImport: (rows: ParsedUserRow[]) => Promise<{
    validRows: ParsedUserRow[];
    errors: any[];
    summary: any;
  }>;
  isImporting: boolean;
  progress: {
    current: number;
    total: number;
    percentage: number;
  };
  error: string | null;
  clearError: () => void;
}

export function useCSVImport(): UseCSVImportReturn {
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    percentage: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const importUsers = useCallback(async (
    rows: ParsedUserRow[],
    options: ImportOptions = {}
  ): Promise<ImportResult> => {
    setIsImporting(true);
    setError(null);
    setProgress({ current: 0, total: rows.length, percentage: 0 });

    try {
      console.log(`🚀 Starting import of ${rows.length} users...`);

      // Import users with progress tracking
      const result = await CSVImportService.importUsers(rows, {
        ...options,
        batchSize: 5, // Smaller batch size for better progress tracking
      });

      console.log(`✅ Import completed: ${result.summary.importedCount} imported, ${result.summary.errorCount} errors`);

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown import error';
      console.error('❌ Import failed:', errorMessage);
      setError(errorMessage);

      return {
        success: false,
        imported: [],
        errors: [{
          row: {} as ParsedUserRow,
          error: errorMessage,
          code: 'UNKNOWN_ERROR' as any,
        }],
        summary: {
          totalRows: rows.length,
          importedCount: 0,
          errorCount: 1,
          skippedCount: rows.length,
        },
      };
    } finally {
      setIsImporting(false);
      setProgress({ current: 0, total: 0, percentage: 0 });
    }
  }, []);

  const previewImport = useCallback(async (rows: ParsedUserRow[]) => {
    try {
      console.log(`🔍 Previewing import of ${rows.length} users...`);
      return await CSVImportService.previewImport(rows);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown preview error';
      console.error('❌ Preview failed:', errorMessage);
      setError(errorMessage);

      return {
        validRows: [],
        errors: [{
          row: {} as ParsedUserRow,
          error: errorMessage,
          code: 'UNKNOWN_ERROR' as any,
        }],
        summary: {
          totalRows: rows.length,
          validRows: 0,
          errorRows: rows.length,
        },
      };
    }
  }, []);

  return {
    importUsers,
    previewImport,
    isImporting,
    progress,
    error,
    clearError,
  };
}
