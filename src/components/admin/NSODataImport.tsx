/**
 * NSO Data Import Component
 * 
 * Admin interface for importing National Statistics Office data from CSV files.
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Upload, Download, Database, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { NSOCSVImportService } from '@/services/NSOCSVImportService';
import toast from 'react-hot-toast';

export function NSODataImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<any>(null);
  const [statistics, setStatistics] = useState<any>(null);

  // Load statistics on mount
  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      const stats = await NSOCSVImportService.getStatistics();
      setStatistics(stats);
    } catch (error) {
      console.error('Failed to load statistics:', error);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.endsWith('.csv')) {
      toast.error('Please select a CSV file');
      return;
    }

    setIsImporting(true);
    setImportProgress(0);
    setImportResult(null);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setImportProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      // Import data
      const result = await NSOCSVImportService.importFromCSV(file);
      
      clearInterval(progressInterval);
      setImportProgress(100);
      setImportResult(result);

      // Reload statistics
      await loadStatistics();

      if (result.errors === 0) {
        toast.success(`Successfully imported ${result.imported} localities!`);
      } else {
        toast.error(`Imported ${result.imported} localities with ${result.errors} errors`);
      }

    } catch (error) {
      toast.error(`Import failed: ${(error as Error).message}`);
      setImportResult({
        success: false,
        imported: 0,
        errors: 1,
        details: { imported: [], errors: [{ row: {}, error: (error as Error).message }] }
      });
    } finally {
      setIsImporting(false);
      // Reset file input
      event.target.value = '';
    }
  };

  const downloadTemplate = () => {
    const template = NSOCSVImportService.generateTemplate();
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nso_data_template.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Template downloaded!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            NSO Data Import
          </CardTitle>
          <CardDescription>
            Import official statistics from National Statistics Office Malta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Statistics */}
          {statistics && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Total Localities</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.totalLocalities}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Total Population</p>
                <p className="text-2xl font-bold text-gray-900">
                  {statistics.totalPopulation.toLocaleString()}
                </p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Avg Population</p>
                <p className="text-2xl font-bold text-gray-900">
                  {statistics.avgPopulation.toLocaleString()}
                </p>
              </div>
              <div className="bg-yellow-50 p-3 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Latest Year</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.latestYear || 'N/A'}</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Oldest Year</p>
                <p className="text-2xl font-bold text-gray-900">{statistics.oldestYear || 'N/A'}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Button
              onClick={downloadTemplate}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Download Template
            </Button>

            <label htmlFor="csv-upload">
              <Button
                disabled={isImporting}
                className="flex items-center gap-2"
                asChild
              >
                <span>
                  <Upload className="h-4 w-4" />
                  {isImporting ? 'Importing...' : 'Upload CSV'}
                </span>
              </Button>
              <input
                id="csv-upload"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileSelect}
                disabled={isImporting}
              />
            </label>
          </div>

          {/* Progress */}
          {isImporting && (
            <div className="space-y-2">
              <Progress value={importProgress} />
              <p className="text-sm text-gray-600 text-center">
                Importing data... {importProgress}%
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import Result */}
      {importResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {importResult.errors === 0 ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-yellow-600" />
              )}
              Import Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Successfully Imported</p>
                <p className="text-3xl font-bold text-green-700">{importResult.imported}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Errors</p>
                <p className="text-3xl font-bold text-red-700">{importResult.errors}</p>
              </div>
            </div>

            {/* Errors List */}
            {importResult.errors > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Errors:</h3>
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {importResult.details.errors.map((err: any, idx: number) => (
                    <Alert key={idx}>
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Row {idx + 1}</AlertTitle>
                      <AlertDescription className="text-xs">
                        {err.error}
                        <br />
                        <code className="text-xs">{JSON.stringify(err.row)}</code>
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </div>
            )}

            {/* Success List (first 10) */}
            {importResult.imported > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">
                  Imported Localities (showing first 10):
                </h3>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <ul className="text-sm space-y-1">
                    {importResult.details.imported.slice(0, 10).map((item: any, idx: number) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle className="h-3 w-3 text-green-600" />
                        <span className="font-medium">{item.locality}</span>
                        <span className="text-gray-500">
                          (Pop: {item.population?.toLocaleString() || 'N/A'})
                        </span>
                      </li>
                    ))}
                  </ul>
                  {importResult.imported > 10 && (
                    <p className="text-xs text-gray-500 mt-2">
                      ...and {importResult.imported - 10} more
                    </p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Instructions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <h4 className="font-semibold mb-1">1. Download Template</h4>
            <p className="text-gray-600">
              Click "Download Template" to get a CSV file with the correct format and example data.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-1">2. Fill in Data</h4>
            <p className="text-gray-600">
              Open the template in Excel or Google Sheets and fill in the NSO data for each locality.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-1">3. Upload CSV</h4>
            <p className="text-gray-600">
              Save your file as CSV and click "Upload CSV" to import the data.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-1">4. Review Results</h4>
            <p className="text-gray-600">
              Check the import results for any errors and fix them if needed.
            </p>
          </div>
          
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Data Sources</AlertTitle>
            <AlertDescription className="text-xs">
              Download official NSO data from:{' '}
              <a 
                href="https://nso.gov.mt/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                https://nso.gov.mt/
              </a>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
