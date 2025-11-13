/**
 * Event Import Dialog
 * CSV import interface for events
 */

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { 
  Upload, 
  Download, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  FileText 
} from 'lucide-react';
import { eventImportService } from '@/services/EventImportService';
import type { EventImportResult } from '@/domain/entities/events';

interface EventImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: (result: EventImportResult) => void;
}

export function EventImportDialog({
  open,
  onOpenChange,
  onImportComplete
}: EventImportDialogProps) {
  const [file, setFile] = React.useState<File | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [result, setResult] = React.useState<EventImportResult | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setResult(null);

    try {
      const importResult = await eventImportService.importFromCSV(file);
      setResult(importResult);
      
      if (onImportComplete) {
        onImportComplete(importResult);
      }
    } catch (error: any) {
      setResult({
        success: false,
        total_rows: 0,
        imported: 0,
        skipped: 0,
        errors: [{
          row: 0,
          message: error.message
        }],
        events: []
      });
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    eventImportService.downloadTemplate();
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    handleReset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Events from CSV</DialogTitle>
          <DialogDescription>
            Upload a CSV file to import multiple events at once
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Download Template */}
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Need a template?
                </p>
                <p className="text-xs text-blue-700">
                  Download our CSV template with sample data
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadTemplate}
              className="border-blue-300 text-blue-700 hover:bg-blue-100"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>

          {/* File Upload */}
          {!result && (
            <div className="space-y-3">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="csv-upload"
                />
                <label
                  htmlFor="csv-upload"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="h-10 w-10 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      {file ? file.name : 'Click to upload CSV file'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      CSV files only, max 10MB
                    </p>
                  </div>
                </label>
              </div>

              {file && !importing && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded border">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-600" />
                    <span className="text-sm text-gray-700">{file.name}</span>
                    <span className="text-xs text-gray-500">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Progress */}
          {importing && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent" />
                <span className="text-sm text-gray-700">Importing events...</span>
              </div>
              <Progress value={undefined} className="h-2" />
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded border text-center">
                  <p className="text-2xl font-bold text-gray-900">
                    {result.total_rows}
                  </p>
                  <p className="text-xs text-gray-600">Total Rows</p>
                </div>
                <div className="p-3 bg-green-50 rounded border border-green-200 text-center">
                  <p className="text-2xl font-bold text-green-700">
                    {result.imported}
                  </p>
                  <p className="text-xs text-green-600">Imported</p>
                </div>
                <div className="p-3 bg-red-50 rounded border border-red-200 text-center">
                  <p className="text-2xl font-bold text-red-700">
                    {result.skipped}
                  </p>
                  <p className="text-xs text-red-600">Skipped</p>
                </div>
              </div>

              {/* Success Message */}
              {result.success && (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Successfully imported {result.imported} event{result.imported !== 1 ? 's' : ''}!
                  </AlertDescription>
                </Alert>
              )}

              {/* Errors */}
              {result.errors.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <p className="text-sm font-medium text-red-900">
                      {result.errors.length} Error{result.errors.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 p-3 bg-red-50 rounded border border-red-200">
                    {result.errors.map((error, index) => (
                      <div key={index} className="text-xs text-red-800">
                        <span className="font-medium">Row {error.row}:</span>{' '}
                        {error.field && <span className="text-red-600">{error.field} - </span>}
                        {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Imported Events */}
              {result.events.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-900">
                    Imported Events:
                  </p>
                  <div className="max-h-40 overflow-y-auto space-y-1 p-3 bg-green-50 rounded border border-green-200">
                    {result.events.map((event) => (
                      <div key={event.id} className="text-xs text-green-800">
                        <CheckCircle className="h-3 w-3 inline mr-1 text-green-600" />
                        {event.name} - {event.locality}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {!result ? (
            <>
              <Button variant="secondary" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleImport}
                disabled={!file || importing}
              >
                {importing ? 'Importing...' : 'Import Events'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={handleReset}>
                Import Another File
              </Button>
              <Button onClick={handleClose}>
                Done
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
