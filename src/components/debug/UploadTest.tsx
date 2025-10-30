// Debug component to test document upload
import React, { useState } from 'react';
import { useDocumentUpload } from '@/hooks/useDocumentUpload';
import { useTenant } from '@/hooks/useTenant';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

export function UploadTest() {
  const [file, setFile] = useState<File | null>(null);
  const documentUpload = useDocumentUpload();
  const { currentTenant } = useTenant();
  const { user } = useAuth();

  const handleTestUpload = async () => {
    if (!file || !currentTenant || !user) {
      console.error('Missing file, tenant, or user');
      return;
    }

    console.log('🧪 Testing upload with:', {
      fileName: file.name,
      tenantId: currentTenant.tenant_id,
      userId: user.id
    });

    try {
      const result = await documentUpload.mutateAsync({
        file,
        projectId: 'test-project-id', // Use a real project ID for testing
        category: 'photos'
      });
      console.log('✅ Test upload successful:', result);
    } catch (error) {
      console.error('❌ Test upload failed:', error);
    }
  };

  return (
    <div className="p-4 border rounded">
      <h3 className="text-lg font-semibold mb-4">Upload Debug Test</h3>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="mb-4"
      />
      <Button
        onClick={handleTestUpload}
        disabled={!file || documentUpload.isPending}
      >
        {documentUpload.isPending ? 'Uploading...' : 'Test Upload'}
      </Button>
    </div>
  );
}
