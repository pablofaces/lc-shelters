import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCSVImport } from '@/hooks/useCSVImport';
import { CSVParser, ParsedUserRow } from '@/utils/csvParser';
import { UserValidationService } from '@/services/UserValidationService';
import { UploadIcon, FileIcon, AlertCircleIcon, CheckCircleIcon, XCircleIcon, DownloadIcon } from 'lucide-react';

interface BulkImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete?: () => void;
}

export function BulkImportDialog({ isOpen, onClose, onImportComplete }: BulkImportDialogProps) {
  const [step, setStep] = useState<'upload' | 'preview' | 'import' | 'complete'>('upload');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedUserRow[]>([]);
  const [validationResults, setValidationResults] = useState<{
    validRows: ParsedUserRow[];
    errors: any[];
    summary: any;
  } | null>(null);
  const [importResults, setImportResults] = useState<any>(null);

  const { importUsers, previewImport, isImporting, progress, error, clearError } = useCSVImport();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setCsvFile(file);
      clearError();
    }
  }, [clearError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'text/plain': ['.txt'],
    },
    multiple: false,
  });

  const handleFileUpload = async () => {
    if (!csvFile) return;

    try {
      // Parse CSV
      const csvContent = await csvFile.text();
      const parseResult = CSVParser.parseUserCSV(csvContent);

      if (!parseResult.success) {
        setValidationResults({
          validRows: [],
          errors: parseResult.errors.map(err => ({
            row: err.row,
            message: err.message,
            field: err.field,
            value: err.value,
          })),
          summary: parseResult.meta,
        });
        setStep('preview');
        return;
      }

      setParsedData(parseResult.data);

      // Validate against database
      const validationResult = await previewImport(parseResult.data);
      setValidationResults(validationResult);
      setStep('preview');
    } catch (err) {
      console.error('Error processing CSV:', err);
    }
  };

  const handleImport = async () => {
    if (!validationResults?.validRows.length) return;

    setStep('import');

    try {
      const result = await importUsers(validationResults.validRows, {
        skipValidation: true, // Already validated
      });

      setImportResults(result);
      setStep('complete');

      if (onImportComplete) {
        onImportComplete();
      }
    } catch (err) {
      console.error('Import failed:', err);
    }
  };

  const downloadErrorReport = () => {
    if (!importResults?.errors.length) return;

    const csvContent = [
      ['Row', 'Email', 'Name', 'Council', 'Error', 'Error Code'],
      ...importResults.errors.map((err: any) => [
        err.row?.councilName || '',
        err.row?.email || '',
        `${err.row?.firstName} ${err.row?.lastName}`,
        err.row?.councilName || '',
        err.error,
        err.code,
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bulk-import-errors-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetDialog = () => {
    setStep('upload');
    setCsvFile(null);
    setParsedData([]);
    setValidationResults(null);
    setImportResults(null);
    clearError();
  };

  const handleClose = () => {
    if (!isImporting) {
      resetDialog();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UploadIcon className="h-5 w-5" />
            Bulk Import Users
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple users at once. They will be added with pending invitation status.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircleIcon className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Upload Step */}
          {step === 'upload' && (
            <div className="space-y-4">
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <input {...getInputProps()} />
                <UploadIcon className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                {isDragActive ? (
                  <p className="text-lg font-medium text-blue-600">Drop the CSV file here</p>
                ) : (
                  <div>
                    <p className="text-lg font-medium mb-2">Drop CSV file here, or click to browse</p>
                    <p className="text-sm text-gray-500">
                      Supports CSV files with user data (Council Name, Title, Name, Surname, Designation, Email)
                    </p>
                  </div>
                )}
              </div>

              {csvFile && (
                <div className="flex items-center gap-3 p-4 border rounded-lg bg-green-50">
                  <FileIcon className="h-8 w-8 text-green-600" />
                  <div className="flex-1">
                    <p className="font-medium">{csvFile.name}</p>
                    <p className="text-sm text-gray-600">
                      {(csvFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Preview Step */}
          {step === 'preview' && validationResults && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Import Preview</h3>
                <div className="flex gap-2">
                  <Badge variant="outline">
                    {validationResults.summary.validRows} valid
                  </Badge>
                  <Badge variant="destructive">
                    {validationResults.summary.errorRows} errors
                  </Badge>
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {validationResults.summary.validRows}
                  </div>
                  <div className="text-sm text-gray-600">Valid Users</div>
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {validationResults.summary.errorRows}
                  </div>
                  <div className="text-sm text-gray-600">Errors</div>
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {validationResults.summary.totalRows}
                  </div>
                  <div className="text-sm text-gray-600">Total Rows</div>
                </div>
              </div>

              {/* Errors Table */}
              {validationResults.errors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-red-700">Errors Found:</h4>
                  <ScrollArea className="h-48 border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Council</TableHead>
                          <TableHead>Error Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {validationResults.errors.map((error, index) => {
                          const row = typeof error.row === 'object' ? error.row : {};
                          return (
                            <TableRow key={index}>
                              <TableCell className="font-medium">
                                {row.title} {row.firstName} {row.lastName}
                              </TableCell>
                              <TableCell className="font-mono text-sm">{row.email || '-'}</TableCell>
                              <TableCell>{row.councilName || '-'}</TableCell>
                              <TableCell className="text-red-700">
                                <div className="space-y-1">
                                  <div className="font-medium">{error.error}</div>
                                  {error.field && (
                                    <div className="text-xs text-gray-600">Field: {error.field}</div>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              )}

              {/* Valid Users Preview */}
              {validationResults.validRows.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-green-700">Valid Users Preview:</h4>
                  <ScrollArea className="h-48 border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Council</TableHead>
                          <TableHead>Role</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {validationResults.validRows.slice(0, 10).map((user, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              {user.title} {user.firstName} {user.lastName}
                            </TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>{user.councilName}</TableCell>
                            <TableCell>{user.designation}</TableCell>
                          </TableRow>
                        ))}
                        {validationResults.validRows.length > 10 && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-gray-500">
                              ... and {validationResults.validRows.length - 10} more users
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              )}
            </div>
          )}

          {/* Import Step */}
          {step === 'import' && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Importing Users...</h3>
                <Progress value={progress.percentage} className="w-full mb-2" />
                <p className="text-sm text-gray-600">
                  {progress.current} / {progress.total} users processed
                </p>
              </div>
            </div>
          )}

          {/* Complete Step */}
          {step === 'complete' && importResults && (
            <div className="space-y-4">
              <div className="text-center">
                <CheckCircleIcon className="h-16 w-16 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Import Complete!</h3>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 border rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {importResults.summary.totalRows}
                  </div>
                  <div className="text-sm text-gray-600">Total</div>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {importResults.summary.importedCount}
                  </div>
                  <div className="text-sm text-gray-600">Imported</div>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {importResults.summary.errorCount}
                  </div>
                  <div className="text-sm text-gray-600">Errors</div>
                </div>
                <div className="p-4 border rounded-lg text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {importResults.summary.skippedCount}
                  </div>
                  <div className="text-sm text-gray-600">Skipped</div>
                </div>
              </div>

              {importResults.errors.length > 0 && (
                <Alert>
                  <AlertCircleIcon className="h-4 w-4" />
                  <AlertDescription>
                    {importResults.errors.length} users could not be imported.
                    <Button
                      variant="link"
                      size="sm"
                      onClick={downloadErrorReport}
                      className="ml-2 h-auto p-0"
                    >
                      <DownloadIcon className="h-4 w-4 mr-1" />
                      Download Error Report
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {step === 'upload' && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleFileUpload} disabled={!csvFile}>
                Preview Import
              </Button>
            </>
          )}

          {step === 'preview' && (
            <>
              <Button variant="outline" onClick={() => setStep('upload')}>
                Back
              </Button>
              <Button
                onClick={handleImport}
                disabled={!validationResults?.validRows.length}
              >
                Import {validationResults?.validRows.length || 0} Users
              </Button>
            </>
          )}

          {step === 'import' && (
            <Button disabled>
              Importing... ({progress.percentage.toFixed(0)}%)
            </Button>
          )}

          {step === 'complete' && (
            <>
              {importResults?.errors.length > 0 && (
                <Button variant="outline" onClick={downloadErrorReport}>
                  <DownloadIcon className="h-4 w-4 mr-2" />
                  Download Errors
                </Button>
              )}
              <Button onClick={handleClose}>
                Close
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
