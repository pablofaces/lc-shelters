/**
 * Adaptive Sampling System for Traffic Measurement
 * 
 * Automatically adjusts measurement frequency based on:
 * - Prediction accuracy (estimated vs measured)
 * - Pattern stability over time
 * - Data reliability scores
 * 
 * Principle: If estimates are accurate, measure less. If inaccurate, measure more.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface Street {
  id: string;
  name: string;
  locality: string;
  estimatedTraffic: number;
  measuredTraffic?: number;
  lastMeasured?: Date;
  measurementCount: number;
  accuracyScore: number;
  samplingTier: 'high' | 'medium' | 'low' | 'minimal';
  nextMeasurement: Date;
}

interface AccuracyMetrics {
  meanAbsoluteError: number;  // Average error
  meanPercentageError: number; // Average % error
  r_squared: number;           // Correlation
  stability: number;           // Pattern stability (0-1)
}

interface SamplingDecision {
  street: string;
  currentTier: string;
  newTier: string;
  reason: string;
  nextMeasurement: Date;
  costImpact: number;
}

/**
 * Calculate accuracy metrics for a street
 */
function calculateAccuracy(
  estimated: number[],
  measured: number[]
): AccuracyMetrics {
  
  if (measured.length === 0) {
    return {
      meanAbsoluteError: Infinity,
      meanPercentageError: Infinity,
      r_squared: 0,
      stability: 0
    };
  }
  
  // Mean Absolute Error
  const mae = measured.reduce((sum, m, i) => {
    return sum + Math.abs(m - estimated[i]);
  }, 0) / measured.length;
  
  // Mean Percentage Error
  const mpe = measured.reduce((sum, m, i) => {
    return sum + Math.abs((m - estimated[i]) / m) * 100;
  }, 0) / measured.length;
  
  // R-squared (correlation)
  const meanMeasured = measured.reduce((a, b) => a + b, 0) / measured.length;
  const ssTotal = measured.reduce((sum, m) => sum + Math.pow(m - meanMeasured, 2), 0);
  const ssResidual = measured.reduce((sum, m, i) => sum + Math.pow(m - estimated[i], 2), 0);
  const r_squared = 1 - (ssResidual / ssTotal);
  
  // Pattern stability (variance of errors)
  const errors = measured.map((m, i) => Math.abs(m - estimated[i]));
  const meanError = errors.reduce((a, b) => a + b, 0) / errors.length;
  const variance = errors.reduce((sum, e) => sum + Math.pow(e - meanError, 2), 0) / errors.length;
  const stability = 1 / (1 + variance / meanError); // Normalize to 0-1
  
  return {
    meanAbsoluteError: mae,
    meanPercentageError: mpe,
    r_squared: Math.max(0, r_squared),
    stability
  };
}

/**
 * Determine sampling tier based on accuracy
 */
function determineSamplingTier(
  accuracy: AccuracyMetrics,
  measurementCount: number,
  advertisingValue: 'high' | 'medium' | 'low'
): 'high' | 'medium' | 'low' | 'minimal' {
  
  // Not enough data yet - keep measuring
  if (measurementCount < 3) {
    return 'high';
  }
  
  // Excellent accuracy - reduce sampling
  if (
    accuracy.meanPercentageError < 10 &&
    accuracy.r_squared > 0.90 &&
    accuracy.stability > 0.85
  ) {
    // But keep high-value streets at medium minimum
    if (advertisingValue === 'high') {
      return 'medium';
    }
    return 'minimal';
  }
  
  // Good accuracy - moderate sampling
  if (
    accuracy.meanPercentageError < 15 &&
    accuracy.r_squared > 0.80 &&
    accuracy.stability > 0.75
  ) {
    if (advertisingValue === 'high') {
      return 'medium';
    }
    return 'low';
  }
  
  // Fair accuracy - regular sampling
  if (
    accuracy.meanPercentageError < 25 &&
    accuracy.r_squared > 0.70
  ) {
    if (advertisingValue === 'high') {
      return 'high';
    }
    return 'medium';
  }
  
  // Poor accuracy - increase sampling
  return 'high';
}

/**
 * Calculate next measurement date based on tier
 */
function getNextMeasurementDate(tier: string): Date {
  const now = new Date();
  
  switch (tier) {
    case 'high':
      // Weekly
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    case 'medium':
      // Monthly
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    case 'low':
      // Quarterly
      return new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    
    case 'minimal':
      // Annually
      return new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    
    default:
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
}

/**
 * Evaluate all streets and adjust sampling
 */
async function evaluateAndAdjustSampling(): Promise<SamplingDecision[]> {
  
  console.log('🔍 ADAPTIVE SAMPLING EVALUATION\n');
  console.log('='.repeat(80));
  
  // Get all streets with measurement history
  const { data: streets, error } = await supabase
    .from('bus_stop_refs')
    .select(`
      id,
      street_name,
      locality,
      daily_vehicular_traffic,
      traffic_confidence,
      traffic_measured_at
    `)
    .not('daily_vehicular_traffic', 'is', null);
  
  if (error) {
    console.error('❌ Error fetching streets:', error);
    return [];
  }
  
  console.log(`\n📊 Evaluating ${streets?.length || 0} streets...\n`);
  
  const decisions: SamplingDecision[] = [];
  let tierChanges = 0;
  let costSavings = 0;
  
  for (const street of streets || []) {
    try {
      // Get measurement history
      const { data: measurements } = await supabase
        .from('traffic_measurements')
        .select('actual_speed_kmh, estimated_vehicles, measured_at')
        .eq('street_name', street.street_name)
        .order('measured_at', { ascending: false })
        .limit(10);
      
      if (!measurements || measurements.length < 2) {
        // Not enough data yet
        continue;
      }
      
      // Get estimated traffic (from correlation model)
      const estimated = Array(measurements.length).fill(street.daily_vehicular_traffic / 24);
      const measured = measurements.map(m => m.estimated_vehicles * 24); // Convert to daily
      
      // Calculate accuracy
      const accuracy = calculateAccuracy(estimated, measured);
      
      // Determine advertising value (from annual passengers or location)
      const advertisingValue = determineAdvertisingValue(street);
      
      // Get current tier
      const currentTier = street.traffic_confidence === 'high' ? 'high' :
                         street.traffic_confidence === 'medium' ? 'medium' : 'low';
      
      // Determine new tier
      const newTier = determineSamplingTier(
        accuracy,
        measurements.length,
        advertisingValue
      );
      
      // If tier changed, record decision
      if (newTier !== currentTier) {
        const nextMeasurement = getNextMeasurementDate(newTier);
        
        // Calculate cost impact
        const oldCost = getTierCost(currentTier);
        const newCost = getTierCost(newTier);
        const costImpact = newCost - oldCost;
        
        decisions.push({
          street: street.street_name,
          currentTier,
          newTier,
          reason: generateReason(accuracy, newTier),
          nextMeasurement,
          costImpact
        });
        
        // Update database
        await supabase
          .from('bus_stop_refs')
          .update({
            traffic_confidence: newTier,
            traffic_measured_at: new Date().toISOString()
          })
          .eq('id', street.id);
        
        tierChanges++;
        costSavings += -costImpact; // Negative cost = savings
      }
      
    } catch (error: any) {
      console.error(`   ❌ Error evaluating ${street.street_name}:`, error.message);
    }
  }
  
  // Display results
  console.log('\n' + '='.repeat(80));
  console.log('📊 EVALUATION COMPLETE');
  console.log('='.repeat(80));
  console.log(`\nStreets evaluated: ${streets?.length || 0}`);
  console.log(`Tier changes: ${tierChanges}`);
  console.log(`Annual cost impact: $${costSavings.toFixed(2)} ${costSavings > 0 ? 'savings' : 'increase'}`);
  
  // Show tier distribution
  const tierCounts = decisions.reduce((acc, d) => {
    acc[d.newTier] = (acc[d.newTier] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  console.log('\n📈 New Tier Distribution:');
  console.log(`   High (weekly): ${tierCounts.high || 0} streets`);
  console.log(`   Medium (monthly): ${tierCounts.medium || 0} streets`);
  console.log(`   Low (quarterly): ${tierCounts.low || 0} streets`);
  console.log(`   Minimal (annually): ${tierCounts.minimal || 0} streets`);
  
  // Show examples
  if (decisions.length > 0) {
    console.log('\n📋 Example Changes:');
    decisions.slice(0, 5).forEach(d => {
      const arrow = d.currentTier === d.newTier ? '→' : 
                   getTierLevel(d.newTier) < getTierLevel(d.currentTier) ? '↓' : '↑';
      console.log(`   ${d.street}: ${d.currentTier} ${arrow} ${d.newTier}`);
      console.log(`      Reason: ${d.reason}`);
      console.log(`      Next: ${d.nextMeasurement.toLocaleDateString()}`);
      console.log(`      Cost: ${d.costImpact > 0 ? '+' : ''}$${d.costImpact.toFixed(2)}/year`);
    });
  }
  
  console.log('\n' + '='.repeat(80));
  
  return decisions;
}

/**
 * Helper: Determine advertising value
 */
function determineAdvertisingValue(street: any): 'high' | 'medium' | 'low' {
  // High-value: City centers, high traffic
  const highValueLocalities = ['Valletta', 'Sliema', 'St Julians', 'Paceville'];
  if (highValueLocalities.includes(street.locality)) {
    return 'high';
  }
  
  // Medium-value: Suburban, moderate traffic
  const mediumValueLocalities = ['Birkirkara', 'Mosta', 'Naxxar', 'Qormi'];
  if (mediumValueLocalities.includes(street.locality)) {
    return 'medium';
  }
  
  // Low-value: Residential, rural
  return 'low';
}

/**
 * Helper: Get annual cost per tier
 */
function getTierCost(tier: string): number {
  const costsPerMeasurement = 0.035; // 7 hours × $0.005
  
  switch (tier) {
    case 'high':
      return costsPerMeasurement * 52; // Weekly = $1.82/year
    case 'medium':
      return costsPerMeasurement * 12; // Monthly = $0.42/year
    case 'low':
      return costsPerMeasurement * 4;  // Quarterly = $0.14/year
    case 'minimal':
      return costsPerMeasurement * 1;  // Annually = $0.035/year
    default:
      return costsPerMeasurement * 12;
  }
}

/**
 * Helper: Get tier level for comparison
 */
function getTierLevel(tier: string): number {
  switch (tier) {
    case 'high': return 4;
    case 'medium': return 3;
    case 'low': return 2;
    case 'minimal': return 1;
    default: return 3;
  }
}

/**
 * Helper: Generate reason for tier change
 */
function generateReason(accuracy: AccuracyMetrics, newTier: string): string {
  if (newTier === 'minimal') {
    return `Excellent accuracy (${accuracy.meanPercentageError.toFixed(1)}% error, R²=${accuracy.r_squared.toFixed(2)})`;
  } else if (newTier === 'low') {
    return `Good accuracy (${accuracy.meanPercentageError.toFixed(1)}% error, R²=${accuracy.r_squared.toFixed(2)})`;
  } else if (newTier === 'medium') {
    return `Fair accuracy (${accuracy.meanPercentageError.toFixed(1)}% error, R²=${accuracy.r_squared.toFixed(2)})`;
  } else {
    return `Poor accuracy (${accuracy.meanPercentageError.toFixed(1)}% error, R²=${accuracy.r_squared.toFixed(2)}) - needs more data`;
  }
}

/**
 * Schedule next evaluation
 */
async function scheduleNextEvaluation() {
  // Run evaluation weekly
  const nextRun = new Date();
  nextRun.setDate(nextRun.getDate() + 7);
  
  console.log(`\n⏰ Next evaluation scheduled for: ${nextRun.toLocaleString()}`);
  console.log('   (Run this script weekly via cron or GitHub Actions)\n');
}

/**
 * Main execution
 */
async function main() {
  try {
    const decisions = await evaluateAndAdjustSampling();
    await scheduleNextEvaluation();
    
    // Save report
    const report = {
      timestamp: new Date().toISOString(),
      decisions,
      summary: {
        totalChanges: decisions.length,
        costImpact: decisions.reduce((sum, d) => sum + d.costImpact, 0)
      }
    };
    
    // Could save to file or database
    console.log('💾 Evaluation complete. System will auto-adjust sampling frequency.\n');
    
  } catch (error: any) {
    console.error('❌ Fatal error:', error.message);
  }
}

// Run evaluation
main().catch(console.error);
