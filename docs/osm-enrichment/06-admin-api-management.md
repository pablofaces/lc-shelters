# Admin API Management Interface

**Document:** 06-admin-api-management.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 🎯 Overview

The **Admin API Management Interface** provides Faces NGO administrators with a centralized dashboard to:
- Manage external API integrations (OpenStreetMap, TomTom, future partners)
- Configure API keys and credentials
- Monitor usage and costs
- Set rate limits and quotas
- Track health status and performance
- Generate programmatic API keys for partners

**Access:** Faces NGO Owners and Admins only (enforced via RLS)

---

## 📐 Interface Structure

### Navigation Integration

Add new settings tab to existing admin interface:

```
Admin Settings (existing)
└── API Integrations (NEW)
    ├── Data Sources (OpenStreetMap, TomTom)
    ├── Programmatic Partners (DSP/SSP API keys)
    ├── Usage Analytics
    └── Cost Tracking
```

---

## 🎨 Component Specifications

### 1. API Integrations Dashboard

**File:** `src/pages/admin/ApiIntegrations.tsx`

**Route:** `/admin/settings/api-integrations`

```typescript
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plus, RefreshCw, Settings, TrendingUp, DollarSign } from 'lucide-react';
import { supabase } from '@/infra/supabase/client';
import { DataSourcesTab } from './api-integrations/DataSourcesTab';
import { ProgrammaticPartnersTab } from './api-integrations/ProgrammaticPartnersTab';
import { UsageAnalyticsTab } from './api-integrations/UsageAnalyticsTab';
import { CostTrackingTab } from './api-integrations/CostTrackingTab';

export default function ApiIntegrations() {
  const [activeTab, setActiveTab] = useState('data-sources');
  const queryClient = useQueryClient();

  // Fetch all integrations
  const { data: integrations, isLoading } = useQuery({
    queryKey: ['api-integrations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('api_integrations')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Health check all integrations
  const healthCheckMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/integrations/health-check', {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Health check failed');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-integrations'] });
    }
  });

  // Summary stats
  const activeCount = integrations?.filter(i => i.status === 'active').length || 0;
  const totalRequests = integrations?.reduce((sum, i) => sum + (i.total_requests || 0), 0) || 0;
  const estimatedMonthlyCost = integrations?.reduce((sum, i) => sum + (i.estimated_monthly_cost || 0), 0) || 0;

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">API Integrations</h1>
          <p className="text-gray-600 mt-1">
            Manage external API connections and programmatic partners
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            onClick={() => healthCheckMutation.mutate()}
            disabled={healthCheckMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${healthCheckMutation.isPending ? 'animate-spin' : ''}`} />
            Health Check
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Integration
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          title="Active Integrations"
          value={activeCount}
          icon={<Settings className="h-5 w-5 text-blue-600" />}
          trend="+2 this month"
        />
        <SummaryCard
          title="Total Requests (Today)"
          value={totalRequests.toLocaleString()}
          icon={<TrendingUp className="h-5 w-5 text-green-600" />}
          trend="+12% vs yesterday"
        />
        <SummaryCard
          title="Monthly Cost Estimate"
          value={`€${estimatedMonthlyCost.toFixed(2)}`}
          icon={<DollarSign className="h-5 w-5 text-orange-600" />}
          trend="Within budget"
        />
        <SummaryCard
          title="Health Status"
          value="All Systems"
          badge={<Badge variant="success">Operational</Badge>}
          icon={<RefreshCw className="h-5 w-5 text-purple-600" />}
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="data-sources">Data Sources</TabsTrigger>
          <TabsTrigger value="programmatic">Programmatic Partners</TabsTrigger>
          <TabsTrigger value="analytics">Usage Analytics</TabsTrigger>
          <TabsTrigger value="costs">Cost Tracking</TabsTrigger>
        </TabsList>

        <TabsContent value="data-sources" className="mt-6">
          <DataSourcesTab integrations={integrations?.filter(i => i.integration_type === 'data_source')} />
        </TabsContent>

        <TabsContent value="programmatic" className="mt-6">
          <ProgrammaticPartnersTab integrations={integrations?.filter(i => i.integration_type === 'programmatic_partner')} />
        </TabsContent>

        <TabsContent value="analytics" className="mt-6">
          <UsageAnalyticsTab integrations={integrations} />
        </TabsContent>

        <TabsContent value="costs" className="mt-6">
          <CostTrackingTab integrations={integrations} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SummaryCard({ title, value, icon, trend, badge }: any) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-600">{title}</span>
          {icon}
        </div>
        <div className="text-2xl font-bold text-gray-900">
          {value}
        </div>
        {trend && (
          <div className="text-xs text-gray-500 mt-1">{trend}</div>
        )}
        {badge && (
          <div className="mt-2">{badge}</div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### 2. Data Sources Tab

**File:** `src/pages/admin/api-integrations/DataSourcesTab.tsx`

Manage OpenStreetMap, TomTom, and other data source integrations.

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, Activity, AlertCircle, CheckCircle2 } from 'lucide-react';
import { IntegrationConfigDialog } from './IntegrationConfigDialog';
import { useState } from 'react';

export function DataSourcesTab({ integrations }: any) {
  const [configOpen, setConfigOpen] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<any>(null);

  const handleConfigure = (integration: any) => {
    setSelectedIntegration(integration);
    setConfigOpen(true);
  };

  return (
    <div className="space-y-4">
      {integrations?.map((integration: any) => (
        <Card key={integration.id}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              {/* Integration Info */}
              <div className="flex items-start gap-4">
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${
                  integration.health_status === 'healthy' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {integration.health_status === 'healthy' ? (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  ) : (
                    <AlertCircle className="h-6 w-6 text-red-600" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {integration.integration_name}
                    </h3>
                    <Badge variant={getStatusVariant(integration.status)}>
                      {integration.status}
                    </Badge>
                    <Badge variant="outline">
                      {integration.integration_type.replace('_', ' ')}
                    </Badge>
                  </div>

                  <p className="text-sm text-gray-600 mt-1">
                    {integration.base_url || 'No URL configured'}
                  </p>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-4 gap-4 mt-4">
                    <StatItem 
                      label="Total Requests" 
                      value={integration.total_requests?.toLocaleString() || '0'} 
                    />
                    <StatItem 
                      label="Today" 
                      value={integration.total_requests_today?.toLocaleString() || '0'} 
                    />
                    <StatItem 
                      label="Rate Limit" 
                      value={`${integration.rate_limit_per_minute || 0}/min`} 
                    />
                    <StatItem 
                      label="Last Used" 
                      value={integration.last_request_at 
                        ? new Date(integration.last_request_at).toLocaleDateString()
                        : 'Never'
                      } 
                    />
                  </div>

                  {/* Rate Limit Progress */}
                  {integration.rate_limit_per_day && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600">Daily Usage</span>
                        <span className="font-semibold">
                          {integration.total_requests_today} / {integration.rate_limit_per_day}
                          ({Math.round((integration.total_requests_today / integration.rate_limit_per_day) * 100)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${
                            (integration.total_requests_today / integration.rate_limit_per_day) > 0.8
                              ? 'bg-red-500'
                              : 'bg-green-500'
                          }`}
                          style={{ 
                            width: `${Math.min(100, (integration.total_requests_today / integration.rate_limit_per_day) * 100)}%` 
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Health Check Info */}
                  {integration.last_health_check_at && (
                    <div className="mt-3 text-xs text-gray-500">
                      Last health check: {new Date(integration.last_health_check_at).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleConfigure(integration)}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Configure
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                >
                  <Activity className="h-4 w-4 mr-2" />
                  View Logs
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Configuration Dialog */}
      <IntegrationConfigDialog
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        integration={selectedIntegration}
      />
    </div>
  );
}

function StatItem({ label, value }: any) {
  return (
    <div>
      <div className="text-xs text-gray-600">{label}</div>
      <div className="text-sm font-semibold text-gray-900 mt-1">{value}</div>
    </div>
  );
}
```

---

### 3. Integration Configuration Dialog

**File:** `src/pages/admin/api-integrations/IntegrationConfigDialog.tsx`

```typescript
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/infra/supabase/client';
import { useToast } from '@/hooks/use-toast';

export function IntegrationConfigDialog({ open, onClose, integration }: any) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [config, setConfig] = useState({
    integration_name: '',
    status: 'active',
    base_url: '',
    api_key: '',
    rate_limit_per_minute: 60,
    rate_limit_per_day: 10000,
    alert_threshold_percentage: 80,
    alert_email: '',
    notes: ''
  });

  useEffect(() => {
    if (integration) {
      setConfig({
        integration_name: integration.integration_name || '',
        status: integration.status || 'active',
        base_url: integration.base_url || '',
        api_key: integration.api_key || '',
        rate_limit_per_minute: integration.rate_limit_per_minute || 60,
        rate_limit_per_day: integration.rate_limit_per_day || 10000,
        alert_threshold_percentage: integration.alert_threshold_percentage || 80,
        alert_email: integration.alert_email || '',
        notes: integration.notes || ''
      });
    }
  }, [integration]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase
        .from('api_integrations')
        .update(data)
        .eq('id', integration.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-integrations'] });
      toast({
        title: 'Integration updated',
        description: 'Configuration saved successfully'
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
    }
  });

  const handleSave = () => {
    updateMutation.mutate(config);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configure Integration: {integration?.integration_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status */}
          <div className="flex items-center justify-between">
            <div>
              <Label>Integration Status</Label>
              <p className="text-sm text-gray-500">Enable or disable this integration</p>
            </div>
            <Switch
              checked={config.status === 'active'}
              onCheckedChange={(checked) => 
                setConfig({ ...config, status: checked ? 'active' : 'inactive' })
              }
            />
          </div>

          {/* Base URL */}
          <div>
            <Label htmlFor="base_url">Base URL</Label>
            <Input
              id="base_url"
              value={config.base_url}
              onChange={(e) => setConfig({ ...config, base_url: e.target.value })}
              placeholder="https://api.example.com"
            />
          </div>

          {/* API Key */}
          <div>
            <Label htmlFor="api_key">API Key</Label>
            <Input
              id="api_key"
              type="password"
              value={config.api_key}
              onChange={(e) => setConfig({ ...config, api_key: e.target.value })}
              placeholder="Enter API key"
            />
            <p className="text-xs text-gray-500 mt-1">
              API key is encrypted in the database
            </p>
          </div>

          {/* Rate Limits */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rate_limit_minute">Rate Limit (per minute)</Label>
              <Input
                id="rate_limit_minute"
                type="number"
                value={config.rate_limit_per_minute}
                onChange={(e) => setConfig({ ...config, rate_limit_per_minute: parseInt(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="rate_limit_day">Rate Limit (per day)</Label>
              <Input
                id="rate_limit_day"
                type="number"
                value={config.rate_limit_per_day}
                onChange={(e) => setConfig({ ...config, rate_limit_per_day: parseInt(e.target.value) })}
              />
            </div>
          </div>

          {/* Alerts */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="alert_threshold">Alert Threshold (%)</Label>
              <Input
                id="alert_threshold"
                type="number"
                min="0"
                max="100"
                value={config.alert_threshold_percentage}
                onChange={(e) => setConfig({ ...config, alert_threshold_percentage: parseInt(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Alert when usage exceeds this percentage
              </p>
            </div>
            <div>
              <Label htmlFor="alert_email">Alert Email</Label>
              <Input
                id="alert_email"
                type="email"
                value={config.alert_email}
                onChange={(e) => setConfig({ ...config, alert_email: e.target.value })}
                placeholder="admin@example.com"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={config.notes}
              onChange={(e) => setConfig({ ...config, notes: e.target.value })}
              placeholder="Internal notes about this integration..."
              rows={3}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

---

### 4. Programmatic Partners Tab

**File:** `src/pages/admin/api-integrations/ProgrammaticPartnersTab.tsx`

Manage API keys for DSP/SSP partners accessing the programmatic API.

```typescript
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Key, Copy, Trash2, Plus } from 'lucide-react';
import { useState } from 'react';
import { CreatePartnerKeyDialog } from './CreatePartnerKeyDialog';

export function ProgrammaticPartnersTab({ integrations }: any) {
  const [createOpen, setCreateOpen] = useState(false);

  const copyApiKey = (key: string) => {
    navigator.clipboard.writeText(key);
    // Show toast notification
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Partner API Keys</h3>
          <p className="text-sm text-gray-600">
            Manage API keys for external partners accessing programmatic inventory
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Generate New Key
        </Button>
      </div>

      {integrations?.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Key className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No Partner Keys Yet
            </h3>
            <p className="text-gray-600 mb-4">
              Generate API keys for DSP/SSP partners to access your inventory
            </p>
            <Button onClick={() => setCreateOpen(true)}>
              Generate First Key
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {integrations.map((partner: any) => (
            <Card key={partner.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Key className="h-5 w-5 text-purple-600" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-900">
                          {partner.integration_name}
                        </h4>
                        <Badge variant={getStatusVariant(partner.status)}>
                          {partner.status}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                        <span>Requests: {partner.total_requests?.toLocaleString() || 0}</span>
                        <span>•</span>
                        <span>Quota: {partner.rate_limit_per_day?.toLocaleString() || 0}/day</span>
                        <span>•</span>
                        <span>
                          Created: {new Date(partner.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {/* API Key Display */}
                      <div className="mt-2 flex items-center gap-2">
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
                          {partner.api_key ? `${partner.api_key.substring(0, 20)}...` : 'Hidden'}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyApiKey(partner.api_key)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm">
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreatePartnerKeyDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
```

---

## ✅ Admin Interface Checklist

- [x] API Integrations dashboard layout
- [x] Data Sources tab (OSM, TomTom)
- [x] Programmatic Partners tab (DSP/SSP keys)
- [x] Integration configuration dialog
- [x] Partner key generation dialog
- [ ] Usage Analytics tab with charts
- [ ] Cost Tracking tab with billing
- [ ] Health check automation
- [ ] Alert notifications
- [ ] Audit logs
- [ ] Access control (Faces only)

---

**Next Document:** [08-deployment-guide.md](./08-deployment-guide.md) - Production deployment procedures and infrastructure setup
