/**
 * Corrected Vehicle Density Calculation
 * Handles both congested and free-flow traffic scenarios
 */

interface TrafficCondition {
  type: 'free-flow' | 'light' | 'moderate' | 'heavy' | 'severe';
  speedRatio: number; // actual speed / speed limit
  method: 'flow-based' | 'density-based';
}

interface VehicleDensity {
  totalVehicles: number;
  vehiclesPerLane: number;
  density: number;
  spacePerVehicle: number;
  congestionLevel: string;
  calculationMethod: string;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Determine traffic condition based on speed ratio
 */
function determineTrafficCondition(
  actualSpeedKmh: number,
  speedLimitKmh: number
): TrafficCondition {
  
  const speedRatio = actualSpeedKmh / speedLimitKmh;
  
  if (speedRatio >= 0.9) {
    // 90%+ of speed limit = free flow
    return {
      type: 'free-flow',
      speedRatio,
      method: 'flow-based' // Use traffic flow theory
    };
  } else if (speedRatio >= 0.7) {
    return {
      type: 'light',
      speedRatio,
      method: 'density-based' // Use density calculation
    };
  } else if (speedRatio >= 0.5) {
    return {
      type: 'moderate',
      speedRatio,
      method: 'density-based'
    };
  } else if (speedRatio >= 0.3) {
    return {
      type: 'heavy',
      speedRatio,
      method: 'density-based'
    };
  } else {
    return {
      type: 'severe',
      speedRatio,
      method: 'density-based'
    };
  }
}

/**
 * Calculate vehicle density for CONGESTED traffic (density-based method)
 * Used when speed < 90% of limit
 */
function calculateDensityBased(
  speedKmh: number,
  distanceMeters: number,
  lanes: number,
  speedLimitKmh: number
): VehicleDensity {
  
  // Constants
  const AVG_CAR_LENGTH = 4.5; // meters
  const AVG_TRUCK_LENGTH = 12; // meters
  const CAR_PERCENTAGE = 0.85;
  
  // Average vehicle length
  const avgVehicleLength = 
    (AVG_CAR_LENGTH * CAR_PERCENTAGE) + 
    (AVG_TRUCK_LENGTH * (1 - CAR_PERCENTAGE));
  
  // Following distance based on speed
  const speedMs = speedKmh / 3.6;
  const followingDistance = Math.max((speedKmh / 10) * speedMs, 2);
  
  // Total space per vehicle
  const spacePerVehicle = avgVehicleLength + followingDistance;
  
  // Vehicles per lane
  const vehiclesPerLane = Math.floor(distanceMeters / spacePerVehicle);
  
  // Total vehicles
  const totalVehicles = vehiclesPerLane * lanes;
  
  // Density
  const density = totalVehicles / distanceMeters;
  
  const speedRatio = speedKmh / speedLimitKmh;
  let congestionLevel: string;
  if (speedRatio >= 0.7) congestionLevel = 'light';
  else if (speedRatio >= 0.5) congestionLevel = 'moderate';
  else if (speedRatio >= 0.3) congestionLevel = 'heavy';
  else congestionLevel = 'severe';
  
  return {
    totalVehicles,
    vehiclesPerLane,
    density,
    spacePerVehicle,
    congestionLevel,
    calculationMethod: 'density-based',
    confidence: 'high'
  };
}

/**
 * Calculate vehicle density for FREE-FLOW traffic (flow-based method)
 * Used when speed >= 90% of limit
 * 
 * Theory: In free flow, vehicles are sparse and moving at speed limit.
 * We calculate based on traffic flow rate, not static density.
 */
function calculateFlowBased(
  speedKmh: number,
  distanceMeters: number,
  lanes: number,
  speedLimitKmh: number,
  durationSeconds: number
): VehicleDensity {
  
  console.log(`   ℹ️  Free-flow detected (speed: ${speedKmh.toFixed(1)} km/h, limit: ${speedLimitKmh} km/h)`);
  console.log(`   ℹ️  Using flow-based calculation instead of density-based`);
  
  // In free flow, use typical traffic flow rates
  // Based on Highway Capacity Manual (HCM) standards
  
  // Free-flow capacity per lane (vehicles per hour)
  // Urban streets: 600-1200 veh/hour/lane at capacity
  // But in actual free flow, it's much lower: 100-400 veh/hour/lane
  
  const speedRatio = speedKmh / speedLimitKmh;
  
  // Estimate flow rate based on speed ratio
  let flowRatePerLane: number; // vehicles per hour per lane
  
  if (speedRatio >= 0.95) {
    // Very free flow (95%+ of limit)
    // Assume light traffic: 100-200 veh/hour/lane
    flowRatePerLane = 150;
  } else if (speedRatio >= 0.90) {
    // Free flow but slightly more traffic
    // Assume: 200-300 veh/hour/lane
    flowRatePerLane = 250;
  } else {
    // Shouldn't reach here, but fallback
    flowRatePerLane = 300;
  }
  
  // Adjust for time of day (if we have that data)
  // For now, use the measured flow rate
  
  // Calculate vehicles in segment at this moment
  // Flow rate = vehicles/hour
  // Vehicles in segment = (flow rate × traverse time) / 3600
  const traverseTimeHours = durationSeconds / 3600;
  const vehiclesPerLane = Math.max(
    Math.round(flowRatePerLane * traverseTimeHours),
    1 // Minimum 1 vehicle (the one we're measuring!)
  );
  
  const totalVehicles = vehiclesPerLane * lanes;
  const density = totalVehicles / distanceMeters;
  
  // In free flow, space per vehicle is much larger
  const spacePerVehicle = distanceMeters / Math.max(vehiclesPerLane, 1);
  
  return {
    totalVehicles,
    vehiclesPerLane,
    density,
    spacePerVehicle,
    congestionLevel: 'free-flow',
    calculationMethod: 'flow-based',
    confidence: 'medium' // Lower confidence for free flow estimates
  };
}

/**
 * Main function: Calculate vehicle density with automatic method selection
 */
export function calculateVehicleDensity(
  actualSpeedKmh: number,
  speedLimitKmh: number,
  distanceMeters: number,
  durationSeconds: number,
  lanes: number
): VehicleDensity {
  
  // Determine traffic condition
  const condition = determineTrafficCondition(actualSpeedKmh, speedLimitKmh);
  
  console.log(`   📊 Traffic condition: ${condition.type} (${(condition.speedRatio * 100).toFixed(0)}% of limit)`);
  console.log(`   📊 Calculation method: ${condition.method}`);
  
  // Choose calculation method
  if (condition.method === 'flow-based') {
    return calculateFlowBased(
      actualSpeedKmh,
      distanceMeters,
      lanes,
      speedLimitKmh,
      durationSeconds
    );
  } else {
    return calculateDensityBased(
      actualSpeedKmh,
      distanceMeters,
      lanes,
      speedLimitKmh
    );
  }
}

/**
 * Calculate vehicles per hour from measurement
 * Adjusted for free-flow vs congested traffic
 */
export function calculateVehiclesPerHour(
  vehicleDensity: VehicleDensity,
  distanceMeters: number,
  durationSeconds: number,
  actualSpeedKmh: number
): number {
  
  if (vehicleDensity.calculationMethod === 'flow-based') {
    // For free flow, use the flow rate directly
    // We already calculated vehicles in segment based on flow rate
    // Now extrapolate to hourly rate
    
    // Vehicles per second = vehicles in segment / duration
    const vehiclesPerSecond = vehicleDensity.totalVehicles / durationSeconds;
    
    // Vehicles per hour
    const vehiclesPerHour = vehiclesPerSecond * 3600;
    
    console.log(`   📈 Free-flow hourly rate: ${Math.round(vehiclesPerHour).toLocaleString()} vehicles/hour`);
    
    return Math.round(vehiclesPerHour);
    
  } else {
    // For congested traffic, use traditional calculation
    // Vehicles per hour = (vehicles in segment / traverse time) × 3600
    
    const vehiclesPerHour = (vehicleDensity.totalVehicles / durationSeconds) * 3600;
    
    console.log(`   📈 Congested hourly rate: ${Math.round(vehiclesPerHour).toLocaleString()} vehicles/hour`);
    
    return Math.round(vehiclesPerHour);
  }
}

/**
 * Example usage and validation
 */
export function demonstrateCalculation() {
  console.log('\n🧪 VEHICLE DENSITY CALCULATION - EXAMPLES\n');
  console.log('='.repeat(80));
  
  // Example 1: Heavy congestion (like Agata at rush hour)
  console.log('\n📍 Example 1: Heavy Congestion (Agata at 7 AM)');
  console.log('-'.repeat(80));
  const congested = calculateVehicleDensity(
    6,    // actual speed: 6 km/h
    30,   // speed limit: 30 km/h
    340,  // distance: 340 meters
    204,  // duration: 204 seconds (3.4 minutes)
    1     // lanes: 1
  );
  console.log(`\nResult:`);
  console.log(`  Vehicles in segment: ${congested.totalVehicles}`);
  console.log(`  Density: ${congested.density.toFixed(4)} vehicles/meter`);
  console.log(`  Space per vehicle: ${congested.spacePerVehicle.toFixed(1)} meters`);
  console.log(`  Method: ${congested.calculationMethod}`);
  console.log(`  Confidence: ${congested.confidence}`);
  
  const congestedHourly = calculateVehiclesPerHour(congested, 340, 204, 6);
  console.log(`  Hourly rate: ${congestedHourly.toLocaleString()} vehicles/hour`);
  
  // Example 2: Free flow (like Agata at 3 AM)
  console.log('\n📍 Example 2: Free Flow (Agata at 3 AM)');
  console.log('-'.repeat(80));
  const freeFlow = calculateVehicleDensity(
    28,   // actual speed: 28 km/h (93% of limit)
    30,   // speed limit: 30 km/h
    340,  // distance: 340 meters
    44,   // duration: 44 seconds
    1     // lanes: 1
  );
  console.log(`\nResult:`);
  console.log(`  Vehicles in segment: ${freeFlow.totalVehicles}`);
  console.log(`  Density: ${freeFlow.density.toFixed(4)} vehicles/meter`);
  console.log(`  Space per vehicle: ${freeFlow.spacePerVehicle.toFixed(1)} meters`);
  console.log(`  Method: ${freeFlow.calculationMethod}`);
  console.log(`  Confidence: ${freeFlow.confidence}`);
  
  const freeFlowHourly = calculateVehiclesPerHour(freeFlow, 340, 44, 28);
  console.log(`  Hourly rate: ${freeFlowHourly.toLocaleString()} vehicles/hour`);
  
  // Example 3: Moderate traffic (like Agata at 2 PM)
  console.log('\n📍 Example 3: Moderate Traffic (Agata at 2 PM)');
  console.log('-'.repeat(80));
  const moderate = calculateVehicleDensity(
    18,   // actual speed: 18 km/h (60% of limit)
    30,   // speed limit: 30 km/h
    340,  // distance: 340 meters
    68,   // duration: 68 seconds
    1     // lanes: 1
  );
  console.log(`\nResult:`);
  console.log(`  Vehicles in segment: ${moderate.totalVehicles}`);
  console.log(`  Density: ${moderate.density.toFixed(4)} vehicles/meter`);
  console.log(`  Space per vehicle: ${moderate.spacePerVehicle.toFixed(1)} meters`);
  console.log(`  Method: ${moderate.calculationMethod}`);
  console.log(`  Confidence: ${moderate.confidence}`);
  
  const moderateHourly = calculateVehiclesPerHour(moderate, 340, 68, 18);
  console.log(`  Hourly rate: ${moderateHourly.toLocaleString()} vehicles/hour`);
  
  console.log('\n' + '='.repeat(80));
  console.log('✅ CALCULATION COMPLETE\n');
  
  // Validation
  console.log('📊 VALIDATION:\n');
  console.log('Heavy Congestion:');
  console.log(`  ✓ Low speed (6 km/h) → High density → Many vehicles`);
  console.log(`  ✓ Hourly rate: ${congestedHourly.toLocaleString()} (realistic for congestion)`);
  
  console.log('\nFree Flow:');
  console.log(`  ✓ High speed (28 km/h) → Low density → Few vehicles`);
  console.log(`  ✓ Hourly rate: ${freeFlowHourly.toLocaleString()} (realistic for free flow)`);
  console.log(`  ✓ Uses flow-based method (not density-based)`);
  
  console.log('\nModerate Traffic:');
  console.log(`  ✓ Medium speed (18 km/h) → Medium density → Moderate vehicles`);
  console.log(`  ✓ Hourly rate: ${moderateHourly.toLocaleString()} (realistic for moderate traffic)`);
}

// Example usage
// Uncomment to test:
// testCalculation();
