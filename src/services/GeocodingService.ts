/**
 * Geocoding Service
 * Converts addresses to coordinates using Google Maps Geocoding API
 */

interface GeocodeResult {
  lat: number;
  lng: number;
  formatted_address: string;
  place_id: string;
}

interface GeocodeResponse {
  success: boolean;
  result?: GeocodeResult;
  error?: string;
}

export class GeocodingService {
  private apiKey: string;
  private baseUrl = 'https://maps.googleapis.com/maps/api/geocode/json';
  
  constructor() {
    // Support both Vite and Node.js environments
    this.apiKey = typeof import.meta !== 'undefined' && import.meta.env 
      ? import.meta.env.GOOGLE_MAPS_API_KEY || import.meta.env.VITE_GOOGLE_MAPS_API_KEY
      : process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('⚠️  Google Maps API key not found. Geocoding will fail.');
    }
  }
  
  /**
   * Geocode an address to coordinates
   */
  async geocodeAddress(address: string, locality?: string): Promise<GeocodeResponse> {
    if (!this.apiKey) {
      return {
        success: false,
        error: 'Google Maps API key not configured'
      };
    }
    
    try {
      // Build full address with Malta context
      const fullAddress = locality 
        ? `${address}, ${locality}, Malta`
        : `${address}, Malta`;
      
      const url = `${this.baseUrl}?address=${encodeURIComponent(fullAddress)}&key=${this.apiKey}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.status === 'OK' && data.results && data.results.length > 0) {
        const result = data.results[0];
        
        return {
          success: true,
          result: {
            lat: result.geometry.location.lat,
            lng: result.geometry.location.lng,
            formatted_address: result.formatted_address,
            place_id: result.place_id
          }
        };
      } else if (data.status === 'ZERO_RESULTS') {
        return {
          success: false,
          error: 'Address not found'
        };
      } else {
        return {
          success: false,
          error: `Geocoding failed: ${data.status}`
        };
      }
      
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  /**
   * Geocode a venue name in Malta
   */
  async geocodeVenue(venueName: string, locality?: string): Promise<GeocodeResponse> {
    // Try venue name first
    let result = await this.geocodeAddress(venueName, locality);
    
    if (result.success) {
      return result;
    }
    
    // If venue name fails, try just the locality
    if (locality) {
      console.log(`   ⚠️  Venue "${venueName}" not found, using locality "${locality}"`);
      return await this.geocodeAddress(locality, undefined);
    }
    
    return result;
  }
  
  /**
   * Geocode multiple venues in batch
   */
  async geocodeBatch(venues: Array<{ name: string; locality?: string }>): Promise<GeocodeResponse[]> {
    const results: GeocodeResponse[] = [];
    
    for (const venue of venues) {
      const result = await this.geocodeVenue(venue.name, venue.locality);
      results.push(result);
      
      // Rate limiting: wait 200ms between requests (5 requests/second)
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    return results;
  }
  
  /**
   * Get coordinates for a locality (fallback)
   */
  async getLocalityCoordinates(locality: string): Promise<GeocodeResponse> {
    // Known Malta localities with approximate coordinates
    const knownLocalities: { [key: string]: { lat: number; lng: number } } = {
      'valletta': { lat: 35.8989, lng: 14.5146 },
      'sliema': { lat: 35.9122, lng: 14.5019 },
      'st. julians': { lat: 35.9186, lng: 14.4897 },
      'st julians': { lat: 35.9186, lng: 14.4897 },
      'paceville': { lat: 35.9250, lng: 14.4900 },
      'mdina': { lat: 35.8867, lng: 14.4028 },
      'victoria': { lat: 36.0444, lng: 14.2397 }, // Gozo
      'gozo': { lat: 36.0444, lng: 14.2397 },
      'marsaxlokk': { lat: 35.8419, lng: 14.5433 },
      'mellieha': { lat: 35.9564, lng: 14.3625 },
      'bugibba': { lat: 35.9500, lng: 14.4122 },
      'qawra': { lat: 35.9500, lng: 14.4200 },
      'mosta': { lat: 35.9092, lng: 14.4256 },
      'birkirkara': { lat: 35.8972, lng: 14.4611 }
    };
    
    const normalizedLocality = locality.toLowerCase().trim();
    
    if (knownLocalities[normalizedLocality]) {
      const coords = knownLocalities[normalizedLocality];
      return {
        success: true,
        result: {
          lat: coords.lat,
          lng: coords.lng,
          formatted_address: `${locality}, Malta`,
          place_id: `locality_${normalizedLocality}`
        }
      };
    }
    
    // If not in known list, try geocoding
    return await this.geocodeAddress(locality, undefined);
  }
}

// Export singleton instance
export const geocodingService = new GeocodingService();
