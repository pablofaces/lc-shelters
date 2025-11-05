/**
 * Intelligence Demo Page
 * 
 * Demonstrates the intelligence components with mock data
 */

import { SiteIntelligenceCard } from '@/components/intelligence';
import { SiteLocationIntelligence } from '@/domain/entities/osm-enrichment';

export default function IntelligenceDemo() {
  // Mock intelligence data for Tower Road, Sliema
  const mockIntelligence: SiteLocationIntelligence = {
    id: 'intel-001',
    site_id: 'site-001',
    enrichment_data_id: 'enrich-001',
    
    // Scores
    walkability_score: 85,
    commercial_intensity: 72,
    tourism_score: 45,
    transit_connectivity: 90,
    visibility_score: 68,
    
    // Classification
    zone_type: 'commercial_district',
    audience_primary: 'commuters',
    audience_primary_confidence: 0.85,
    premium_tier: 8,
    
    // CPM
    base_rate_multiplier: 2.54,
    suggested_cpm: 8.89,
    
    // Tags
    targeting_tags: [
      'zone:commercial_district',
      'audience:commuters',
      'high-walkability',
      'high-transit',
      'dining-district',
      'coastal',
      'locality:sliema',
      'district:il-gzira-manoel',
      'road:service',
      'medium-density',
      'shopping-center',
      'financial-district'
    ],
    
    // Metadata
    intelligence_version: 1,
    calculated_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Location Intelligence Demo</h1>
        <p className="text-muted-foreground">
          Example: Tower Road, Sliema, Malta
        </p>
      </div>

      {/* Intelligence Card */}
      <div className="max-w-3xl">
        <SiteIntelligenceCard 
          intelligence={mockIntelligence}
          showDetails={true}
        />
      </div>

      {/* Info Section */}
      <div className="max-w-3xl space-y-4 p-6 bg-muted/50 rounded-lg">
        <h2 className="text-xl font-semibold">About This Intelligence</h2>
        
        <div className="space-y-3 text-sm">
          <div>
            <h3 className="font-semibold mb-1">Scoring Methodology:</h3>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li><strong>Walkability (85/100):</strong> Excellent pedestrian infrastructure with sidewalks, crossings, and lighting</li>
              <li><strong>Commercial (72/100):</strong> Strong retail and dining presence, moderate banking services</li>
              <li><strong>Tourism (45/100):</strong> Some tourist amenities but not a primary tourist zone</li>
              <li><strong>Transit (90/100):</strong> Excellent public transport connectivity with multiple bus stops</li>
              <li><strong>Visibility (68/100):</strong> Good road visibility on service road with moderate traffic</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-1">Classification Logic:</h3>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li><strong>Commercial District:</strong> High concentration of shops, restaurants, and services</li>
              <li><strong>Commuter Audience:</strong> Primary audience is daily commuters using public transport</li>
              <li><strong>Tier 8:</strong> Premium location with overall score of 76/100</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-1">CPM Calculation:</h3>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Base CPM: €3.50 (Malta market rate)</li>
              <li>Premium Multiplier: 2.54x (based on Tier 8)</li>
              <li>Score Adjustment: +10% (overall score 76 vs baseline 50)</li>
              <li><strong>Recommended CPM: €8.89</strong></li>
              <li>Range: €6.22 - €13.34 (70%-150% of recommended)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-1">Targeting Tags:</h3>
            <p className="text-muted-foreground">
              12 programmatic advertising tags generated for precise audience targeting.
              Tags include zone classification, audience profile, performance indicators,
              location identifiers, and density metrics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
