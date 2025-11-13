/**
 * Get OpenStreetMap data for Malta bus routes
 * Includes route geometry, stops, and direction information
 */

interface OSMBusRoute {
  routeNumber: string;
  direction: 'outbound' | 'inbound';
  stops: Array<{
    name: string;
    ref: string;
    lat: number;
    lon: number;
    sequence: number;
  }>;
  geometry: Array<[number, number]>; // [lat, lng] pairs
}

/**
 * Query Overpass API for Malta bus routes
 */
async function getOSMBusRoute(routeNumber: string): Promise<OSMBusRoute[]> {
  // Overpass QL query for bus route
  const query = `
    [out:json][timeout:25];
    area["name"="Malta"]->.searchArea;
    (
      relation["route"="bus"]["ref"="${routeNumber}"](area.searchArea);
    );
    out body;
    >;
    out skel qt;
  `;

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error(`Overpass API error: ${response.statusText}`);
  }

  const data = await response.json();
  
  console.log(`\n📊 OSM Data for Route ${routeNumber}:`);
  console.log(`   Found ${data.elements.filter((e: any) => e.type === 'relation').length} route relations`);
  
  // Parse the response
  const routes: OSMBusRoute[] = [];
  
  for (const element of data.elements) {
    if (element.type === 'relation' && element.tags?.route === 'bus') {
      const route: OSMBusRoute = {
        routeNumber: element.tags.ref || routeNumber,
        direction: element.tags.to?.includes('Valletta') ? 'inbound' : 'outbound',
        stops: [],
        geometry: [],
      };
      
      // Extract stops from members
      let sequence = 1;
      for (const member of element.members || []) {
        if (member.role === 'stop' || member.role === 'platform') {
          const node = data.elements.find((e: any) => e.id === member.ref && e.type === 'node');
          if (node) {
            route.stops.push({
              name: node.tags?.name || 'Unknown',
              ref: node.tags?.ref || '',
              lat: node.lat,
              lon: node.lon,
              sequence: sequence++,
            });
          }
        }
      }
      
      console.log(`\n   Route ${route.routeNumber} (${route.direction}):`);
      console.log(`   - From: ${element.tags.from || 'Unknown'}`);
      console.log(`   - To: ${element.tags.to || 'Unknown'}`);
      console.log(`   - Stops: ${route.stops.length}`);
      
      routes.push(route);
    }
  }
  
  return routes;
}

/**
 * Check if a street is one-way
 */
async function isStreetOneWay(lat: number, lon: number): Promise<{
  isOneWay: boolean;
  direction?: string;
  streetName?: string;
}> {
  // Query for the way at this location
  const query = `
    [out:json][timeout:25];
    (
      way(around:10,${lat},${lon})["highway"];
    );
    out body;
  `;

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error(`Overpass API error: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Check for one-way tag
  for (const element of data.elements) {
    if (element.type === 'way' && element.tags) {
      const isOneWay = element.tags.oneway === 'yes' || element.tags.oneway === '1';
      
      return {
        isOneWay,
        direction: element.tags['oneway:direction'] || (isOneWay ? 'forward' : undefined),
        streetName: element.tags.name,
      };
    }
  }
  
  return { isOneWay: false };
}

/**
 * Get route geometry between two points (respects one-way streets)
 */
async function getRouteGeometry(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): Promise<{
  distance: number;
  duration: number;
  geometry: Array<[number, number]>;
}> {
  // Use OSRM for routing (respects one-way streets)
  const response = await fetch(
    `https://router.project-osrm.org/route/v1/driving/` +
    `${fromLon},${fromLat};${toLon},${toLat}?` +
    `overview=full&geometries=geojson`
  );

  if (!response.ok) {
    throw new Error(`OSRM error: ${response.statusText}`);
  }

  const data = await response.json();
  
  if (data.routes && data.routes.length > 0) {
    const route = data.routes[0];
    return {
      distance: route.distance, // meters
      duration: route.duration, // seconds
      geometry: route.geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]]), // [lat, lng]
    };
  }
  
  throw new Error('No route found');
}

// Example usage
async function main() {
  console.log('🗺️  Fetching OpenStreetMap data for Malta bus routes...\n');
  console.log('='.repeat(80));
  
  try {
    // Get Route 21 data from OSM
    console.log('\n📍 Fetching Route 21 from OpenStreetMap...');
    const route21 = await getOSMBusRoute('21');
    
    if (route21.length > 0) {
      console.log('\n✅ Found route data!');
      
      // Check if Manuel Dimech is one-way
      console.log('\n🚦 Checking Manuel Dimech Street...');
      const dimechOneWay = await isStreetOneWay(35.9121, 14.5008);
      console.log(`   One-way: ${dimechOneWay.isOneWay}`);
      console.log(`   Street: ${dimechOneWay.streetName}`);
      console.log(`   Direction: ${dimechOneWay.direction || 'N/A'}`);
      
      // Check route from Ferries to Savoy
      console.log('\n📏 Getting route geometry (Ferries → Savoy)...');
      const geometry = await getRouteGeometry(
        35.9096, 14.5010, // Agata
        35.9101, 14.4979  // Savoy
      );
      console.log(`   Distance: ${geometry.distance.toFixed(0)} meters`);
      console.log(`   Duration: ${geometry.duration.toFixed(0)} seconds`);
      console.log(`   Geometry points: ${geometry.geometry.length}`);
    }
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(80));
}

export { getOSMBusRoute, isStreetOneWay, getRouteGeometry };

// Run main
main().catch(console.error);
