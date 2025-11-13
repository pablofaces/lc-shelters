/**
 * Time Interpolation Module
 * Calculates estimated arrival times for secondary bus stops
 * using speed-based interpolation between major stops
 */

interface Stop {
  stopId: string;
  name: string;
  lat: number;
  lng: number;
  stopType: 'major' | 'secondary';
  hasTimetable: boolean;
  sequence: number;
}

interface TimetableEntry {
  time: string;
  isEstimated: boolean;
  confidence: 'high' | 'medium' | 'low';
  warnings: string[];
  metadata?: {
    speed: number;
    distanceFromPrev: number;
    distanceToNext: number;
    timeFromPrev: number;
    timeToNext: number;
    basedOn: {
      previous: { id: string; name: string };
      next: { id: string; name: string };
    };
  };
}

interface ValidationResult {
  isValid: boolean;
  warnings: string[];
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Calculate distance between two points using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Parse time string to Date object
 */
function parseTime(timeStr: string): Date {
  const parts = timeStr.split(':').map(Number);
  const hours = parts[0];
  const minutes = parts[1];
  const seconds = parts[2] || 0;
  const date = new Date();
  date.setHours(hours, minutes, seconds, 0);
  return date;
}

/**
 * Format Date object to time string
 */
function formatTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Validate estimated time with comprehensive sanity checks
 */
function validateEstimation(
  prevStop: Stop,
  secondaryStop: Stop,
  nextStop: Stop,
  prevTime: Date,
  estimatedTime: Date,
  nextTime: Date,
  speed: number,
  distPrevToSecondary: number,
  distSecondaryToNext: number,
  distPrevToNext: number
): ValidationResult {
  const warnings: string[] = [];
  let confidence: 'high' | 'medium' | 'low' = 'high';

  // 1. Time ordering validation
  if (estimatedTime <= prevTime) {
    return {
      isValid: false,
      warnings: ['Estimated time is before or equal to previous stop'],
      confidence: 'low',
    };
  }

  if (estimatedTime >= nextTime) {
    return {
      isValid: false,
      warnings: ['Estimated time exceeds next stop time'],
      confidence: 'low',
    };
  }

  // 2. Minimum time gaps (at least 5 seconds)
  const timeToPrev = (estimatedTime.getTime() - prevTime.getTime()) / 1000;
  const timeToNext = (nextTime.getTime() - estimatedTime.getTime()) / 1000;

  if (timeToPrev < 5) {
    return {
      isValid: false,
      warnings: [`Too close to previous stop: ${timeToPrev.toFixed(1)}s`],
      confidence: 'low',
    };
  }

  if (timeToNext < 5) {
    return {
      isValid: false,
      warnings: [`Too close to next stop: ${timeToNext.toFixed(1)}s`],
      confidence: 'low',
    };
  }

  // 3. Speed validation (urban bus speeds)
  const MIN_SPEED = 0.5; // 0.5 m/s = 1.8 km/h (very slow, stopped in traffic)
  const MAX_SPEED = 15; // 15 m/s = 54 km/h (max urban speed)

  if (speed < MIN_SPEED) {
    return {
      isValid: false,
      warnings: [`Speed too slow: ${speed.toFixed(2)} m/s - bus likely stopped`],
      confidence: 'low',
    };
  }

  if (speed > MAX_SPEED) {
    warnings.push(`Speed unusually high: ${speed.toFixed(2)} m/s - capped at ${MAX_SPEED} m/s`);
    confidence = 'medium';
  }

  // 4. Distance validation - secondary stop must be between major stops
  if (distPrevToSecondary + distSecondaryToNext > distPrevToNext * 1.2) {
    return {
      isValid: false,
      warnings: ['Secondary stop not on route path - geometry mismatch'],
      confidence: 'low',
    };
  }

  // 5. Position-based confidence
  const positionRatio = distPrevToSecondary / distPrevToNext;

  if (positionRatio < 0.1 || positionRatio > 0.9) {
    confidence = 'medium';
    warnings.push('Very close to major stop - estimation may be less accurate');
  }

  // 6. Time gap validation
  const totalTimeGap = (nextTime.getTime() - prevTime.getTime()) / 1000;

  if (totalTimeGap > 600) {
    // More than 10 minutes
    confidence = 'low';
    warnings.push(`Large time gap between major stops: ${(totalTimeGap / 60).toFixed(1)} minutes`);
  }

  if (totalTimeGap < 30) {
    // Less than 30 seconds
    confidence = 'medium';
    warnings.push('Very short time gap - high sensitivity to errors');
  }

  // 7. Distance reasonableness
  if (distPrevToNext < 50) {
    // Less than 50 meters
    warnings.push('Major stops very close together');
    confidence = 'medium';
  }

  if (distPrevToNext > 2000) {
    // More than 2km
    warnings.push('Major stops very far apart - estimation less reliable');
    confidence = 'low';
  }

  return {
    isValid: true,
    warnings,
    confidence,
  };
}

/**
 * Calculate estimated arrival times for a secondary stop
 */
export function calculateEstimatedTimes(
  route: string,
  secondaryStop: Stop,
  allStopsInSequence: Stop[],
  timetables: Map<string, string[]>
): TimetableEntry[] {
  // 1. Find position of secondary stop in route sequence
  const stopIndex = allStopsInSequence.findIndex((s) => s.stopId === secondaryStop.stopId);

  if (stopIndex === -1) {
    console.warn(`⚠️ Secondary stop ${secondaryStop.name} not found in route sequence`);
    return [];
  }

  // 2. Find previous major stop with timetable
  let prevMajorStop: Stop | null = null;
  for (let i = stopIndex - 1; i >= 0; i--) {
    if (allStopsInSequence[i].hasTimetable) {
      prevMajorStop = allStopsInSequence[i];
      break;
    }
  }

  // 3. Find next major stop with timetable
  let nextMajorStop: Stop | null = null;
  for (let i = stopIndex + 1; i < allStopsInSequence.length; i++) {
    if (allStopsInSequence[i].hasTimetable) {
      nextMajorStop = allStopsInSequence[i];
      break;
    }
  }

  // 4. If we can't find both, return empty (can't estimate)
  if (!prevMajorStop || !nextMajorStop) {
    console.warn(
      `⚠️ Cannot estimate times for ${secondaryStop.name}: ` +
        `Missing ${!prevMajorStop ? 'previous' : 'next'} major stop`
    );
    return [];
  }

  // 5. Get timetables for both major stops
  const prevTimes = timetables.get(prevMajorStop.stopId) || [];
  const nextTimes = timetables.get(nextMajorStop.stopId) || [];

  if (prevTimes.length === 0 || nextTimes.length === 0) {
    console.warn(`⚠️ No timetable data for major stops around ${secondaryStop.name}`);
    return [];
  }

  if (prevTimes.length !== nextTimes.length) {
    console.warn(
      `⚠️ Timetable mismatch: ${prevTimes.length} vs ${nextTimes.length} entries`
    );
  }

  // 6. Calculate distances
  const distPrevToSecondary = calculateDistance(
    prevMajorStop.lat,
    prevMajorStop.lng,
    secondaryStop.lat,
    secondaryStop.lng
  );

  const distSecondaryToNext = calculateDistance(
    secondaryStop.lat,
    secondaryStop.lng,
    nextMajorStop.lat,
    nextMajorStop.lng
  );

  const distPrevToNext = calculateDistance(
    prevMajorStop.lat,
    prevMajorStop.lng,
    nextMajorStop.lat,
    nextMajorStop.lng
  );

  // 7. Calculate for each time slot
  const estimatedTimes: TimetableEntry[] = [];
  const minLength = Math.min(prevTimes.length, nextTimes.length);

  for (let i = 0; i < minLength; i++) {
    try {
      const prevTime = parseTime(prevTimes[i]);
      const nextTime = parseTime(nextTimes[i]);

      // Calculate time difference (in seconds)
      const timeDiff = (nextTime.getTime() - prevTime.getTime()) / 1000;

      // Skip if invalid time ordering
      if (timeDiff <= 0) {
        console.warn(
          `⚠️ Invalid timetable: Next stop ${nextTimes[i]} is before/equal to previous ${prevTimes[i]}`
        );
        continue;
      }

      // Calculate speed (meters per second)
      let speed = distPrevToNext / timeDiff;

      // Cap speed at maximum
      const MAX_SPEED = 15;
      if (speed > MAX_SPEED) {
        speed = MAX_SPEED;
      }

      // Calculate time to reach secondary stop
      const timeToSecondary = distPrevToSecondary / speed;

      // Calculate estimated arrival time
      const estimatedTime = new Date(prevTime.getTime() + timeToSecondary * 1000);

      // Validate the estimation
      const validation = validateEstimation(
        prevMajorStop,
        secondaryStop,
        nextMajorStop,
        prevTime,
        estimatedTime,
        nextTime,
        speed,
        distPrevToSecondary,
        distSecondaryToNext,
        distPrevToNext
      );

      if (!validation.isValid) {
        console.warn(
          `⚠️ Skipping invalid estimation for ${secondaryStop.name} at ${prevTimes[i]}:`,
          validation.warnings
        );
        continue;
      }

      // Calculate time gaps
      const timeFromPrev = (estimatedTime.getTime() - prevTime.getTime()) / 1000;
      const timeToNext = (nextTime.getTime() - estimatedTime.getTime()) / 1000;

      // Store the estimated time
      estimatedTimes.push({
        time: formatTime(estimatedTime),
        isEstimated: true,
        confidence: validation.confidence,
        warnings: validation.warnings,
        metadata: {
          speed: parseFloat(speed.toFixed(2)),
          distanceFromPrev: parseFloat(distPrevToSecondary.toFixed(2)),
          distanceToNext: parseFloat(distSecondaryToNext.toFixed(2)),
          timeFromPrev: Math.round(timeFromPrev),
          timeToNext: Math.round(timeToNext),
          basedOn: {
            previous: {
              id: prevMajorStop.stopId,
              name: prevMajorStop.name,
            },
            next: {
              id: nextMajorStop.stopId,
              name: nextMajorStop.name,
            },
          },
        },
      });
    } catch (error: any) {
      console.error(`❌ Error calculating time for slot ${i}:`, error?.message || error);
    }
  }

  console.log(
    `✅ Calculated ${estimatedTimes.length} estimated times for ${secondaryStop.name} ` +
      `(${estimatedTimes.filter((t) => t.confidence === 'high').length} high confidence)`
  );

  return estimatedTimes;
}

/**
 * Batch process multiple secondary stops
 */
export function processSecondaryStops(
  route: string,
  allStops: Stop[],
  timetables: Map<string, string[]>
): Map<string, TimetableEntry[]> {
  const results = new Map<string, TimetableEntry[]>();

  const secondaryStops = allStops.filter((s) => s.stopType === 'secondary');

  console.log(`\n📊 Processing ${secondaryStops.length} secondary stops for route ${route}...`);

  for (const stop of secondaryStops) {
    const estimatedTimes = calculateEstimatedTimes(route, stop, allStops, timetables);

    if (estimatedTimes.length > 0) {
      results.set(stop.stopId, estimatedTimes);
    }
  }

  return results;
}
