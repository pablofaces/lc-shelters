/**
 * Bus Stop Photo Gallery Component
 * Displays photos from the centralized photos table
 */

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Image as ImageIcon, Camera, MapPin } from "lucide-react";
import { useBusStopPhotos, BusStopPhoto } from "@/hooks/useBusStopPhotos";
import { supabase } from "@/integrations/supabase/client";

interface BusStopPhotoGalleryProps {
  busStopId: string;
  busStopName: string;
}

/**
 * Get the correct photo URL based on storage type
 */
function getPhotoUrl(photo: BusStopPhoto): string {
  if (photo.storage_type === 'supabase_storage') {
    // Get public URL from Supabase Storage
    const { data } = supabase
      .storage
      .from('bus-stop-photos')
      .getPublicUrl(photo.storage_path)
    
    return data.publicUrl
  } else if (photo.storage_type === 'external_url') {
    // Fallback for unmigrated photos (external Google URLs)
    return photo.storage_path
  }
  
  // Fallback placeholder
  return '/placeholder-image.jpg'
}

export function BusStopPhotoGallery({ busStopId, busStopName }: BusStopPhotoGalleryProps) {
  const { data: photos, isLoading } = useBusStopPhotos(busStopId);
  const [selectedPhoto, setSelectedPhoto] = React.useState<number>(0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Photos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse">
            <div className="h-64 md:h-96 bg-gray-200 rounded-lg"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!photos || photos.length === 0) {
    return null; // Don't show card if no photos
  }

  const currentPhoto = photos[selectedPhoto];

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Photos ({photos.length})
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {currentPhoto.source_type === 'google_places' ? 'Google Places' : currentPhoto.source_type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Photo Display */}
        <div className="relative h-64 md:h-96 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg overflow-hidden">
          <img 
            src={getPhotoUrl(currentPhoto)} 
            alt={currentPhoto.caption || `${busStopName} Bus Stop`}
            className="w-full h-full object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          
          {/* Photo Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
            <div className="flex items-center justify-between text-white">
              <div>
                {currentPhoto.caption && (
                  <p className="text-sm font-medium">{currentPhoto.caption}</p>
                )}
                <p className="text-xs opacity-90">
                  {new Date(currentPhoto.uploaded_at).toLocaleDateString('en-GB')}
                </p>
              </div>
              {currentPhoto.direction && (
                <Badge variant="secondary" className="bg-white/20 backdrop-blur-sm">
                  <MapPin className="h-3 w-3 mr-1" />
                  {currentPhoto.direction}
                </Badge>
              )}
            </div>
          </div>

          {/* Navigation Arrows */}
          {photos.length > 1 && (
            <>
              <button
                onClick={() => setSelectedPhoto((prev) => (prev > 0 ? prev - 1 : photos.length - 1))}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                aria-label="Previous photo"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => setSelectedPhoto((prev) => (prev < photos.length - 1 ? prev + 1 : 0))}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                aria-label="Next photo"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Photo Thumbnails */}
        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                onClick={() => setSelectedPhoto(index)}
                className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                  index === selectedPhoto
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <img 
                  src={getPhotoUrl(photo)} 
                  alt={`Thumbnail ${index + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                {photo.is_primary && (
                  <div className="absolute top-1 right-1">
                    <Badge variant="secondary" className="text-[10px] px-1 py-0">
                      Primary
                    </Badge>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Attribution */}
        {currentPhoto.attribution && (
          <p className="text-xs text-muted-foreground">
            Photo: {currentPhoto.attribution}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
