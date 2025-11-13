import { useState } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { PassengerDataImportService } from '@/services/PassengerDataImportService';
import { PassengerDataImportResult } from '@/domain/entities/bus-stop-passenger-data';
import * as XLSX from 'xlsx';

export function PassengerDataImport() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<PassengerDataImportResult | null>(null);
  const [validationResult, setValidationResult] = useState<{ valid: string[]; invalid: string[] } | null>(null);
  const [detectedMonths, setDetectedMonths] = useState<string[]>([]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResult(null);
      setValidationResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setResult(null);
    setValidationResult(null);

    try {
      // Read Excel file
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      
      // Get first sheet
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to array of arrays
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      console.log(`Processing ${rows.length} rows from Excel file`);

      // Parse header row to detect months
      const headerRow = rows[0];
      const monthColumns = PassengerDataImportService.parseHeaderRow(headerRow);
      const monthLabels = monthColumns.map(c => {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[c.month - 1]} ${c.year}`;
      });
      setDetectedMonths(monthLabels);
      console.log('Detected months:', monthLabels);

      // Extract TM references for validation
      const tmRefs = rows.slice(1).map(row => String(row[0]).trim()).filter(Boolean);
      
      // Validate TM references
      console.log('Validating TM references...');
      const validation = await PassengerDataImportService.validateTMReferences(tmRefs);
      setValidationResult(validation);

      if (validation.invalid.length > 0) {
        console.warn(`Found ${validation.invalid.length} invalid TM references:`, validation.invalid);
      }

      // Import data
      console.log('Starting import...');
      const importResult = await PassengerDataImportService.importFromExcel(rows);
      setResult(importResult);
      
      console.log('Import complete:', importResult);
    } catch (error: any) {
      console.error('Import error:', error);
      setResult({
        success: false,
        total_records: 0,
        imported_records: 0,
        failed_records: 0,
        errors: [{ row: 0, tm_ref: '', error: error.message }],
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          Import Bus Stop Passenger Data
        </CardTitle>
        <CardDescription>
          Upload Excel file with monthly passenger counts (Oct 2022 - Sep 2023)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* File Upload */}
        <div className="space-y-2">
          <label htmlFor="file-upload" className="block text-sm font-medium">
            Select Excel File
          </label>
          <div className="flex items-center gap-2">
            <input
              id="file-upload"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              className="flex-1 text-sm"
            />
            <Button
              onClick={handleImport}
              disabled={!file || importing}
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {importing ? 'Importing...' : 'Import'}
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Column A = TM Number, remaining columns = Month/Year (any format: "Oct-22", "October 2022", "10/2022", etc.)
          </p>
        </div>

        {/* Detected Months */}
        {detectedMonths.length > 0 && !importing && (
          <Alert className="border-blue-200 bg-blue-50">
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Detected {detectedMonths.length} months:</strong>
              <div className="mt-2 text-xs">
                {detectedMonths.join(' • ')}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Progress */}
        {importing && (
          <div className="space-y-2">
            <Progress value={undefined} className="w-full" />
            <p className="text-sm text-gray-600">Processing passenger data...</p>
          </div>
        )}

        {/* Validation Results */}
        {validationResult && validationResult.invalid.length > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Warning:</strong> {validationResult.invalid.length} TM references not found in database:
              <div className="mt-2 max-h-32 overflow-y-auto text-xs">
                {validationResult.invalid.slice(0, 10).join(', ')}
                {validationResult.invalid.length > 10 && ` ... and ${validationResult.invalid.length - 10} more`}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Import Results */}
        {result && (
          <div className="space-y-3">
            {result.success ? (
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <strong>Import Successful!</strong>
                  <div className="mt-2 space-y-1 text-sm">
                    <p>✓ Total records: {result.total_records}</p>
                    <p>✓ Imported: {result.imported_records}</p>
                    {result.failed_records > 0 && (
                      <p className="text-orange-600">⚠ Failed: {result.failed_records}</p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="border-red-200 bg-red-50">
                <XCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  <strong>Import Failed</strong>
                  <div className="mt-2 space-y-1 text-sm">
                    <p>Total records: {result.total_records}</p>
                    <p>Imported: {result.imported_records}</p>
                    <p>Failed: {result.failed_records}</p>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Error Details */}
            {result.errors.length > 0 && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3">
                <p className="text-sm font-medium text-red-800 mb-2">
                  Errors ({result.errors.length}):
                </p>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {result.errors.slice(0, 20).map((error, idx) => (
                    <p key={idx} className="text-xs text-red-700">
                      Row {error.row} (TM: {error.tm_ref}): {error.error}
                    </p>
                  ))}
                  {result.errors.length > 20 && (
                    <p className="text-xs text-red-600 font-medium">
                      ... and {result.errors.length - 20} more errors
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="rounded-md bg-blue-50 border border-blue-200 p-3">
          <p className="text-sm font-medium text-blue-900 mb-2">📋 Excel Format:</p>
          <ul className="text-xs text-blue-800 space-y-1">
            <li>• <strong>Column A:</strong> TM Number (e.g., 2458, 6201)</li>
            <li>• <strong>Remaining columns:</strong> Monthly passenger counts</li>
            <li>• <strong>First row (headers):</strong> Month/Year in any format:</li>
            <li className="ml-4">- "Oct-22", "Nov-22", "Dec-22" (short format)</li>
            <li className="ml-4">- "October 2022", "November 2022" (long format)</li>
            <li className="ml-4">- "10/2022", "11/2022" (numeric format)</li>
            <li className="ml-4">- "2022-10", "2022-11" (ISO format)</li>
            <li>• System automatically detects month/year from headers</li>
            <li>• Works with any time period (not limited to Oct-22 to Sep-23)</li>
            <li>• Duplicate data will be updated (upsert)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
