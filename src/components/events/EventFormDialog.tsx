/**
 * Event Form Dialog
 * Manual event entry and editing
 */

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
// Using native select since custom Select components not available
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar, MapPin, Users, Zap, AlertCircle } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import type { Event, EventCategoryName } from '@/domain/entities/events';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: Event; // For editing
  onSuccess?: (event: Event) => void;
}

const EVENT_CATEGORIES: Array<{ value: EventCategoryName; label: string }> = [
  { value: 'festival', label: 'Festival' },
  { value: 'concert', label: 'Concert' },
  { value: 'sports', label: 'Sports Event' },
  { value: 'religious', label: 'Religious Event' },
  { value: 'cultural', label: 'Cultural Event' },
  { value: 'market', label: 'Market/Fair' },
  { value: 'parade', label: 'Parade' },
  { value: 'fireworks', label: 'Fireworks' },
  { value: 'conference', label: 'Conference' },
  { value: 'exhibition', label: 'Exhibition' },
];

export function EventFormDialog({
  open,
  onOpenChange,
  event,
  onSuccess
}: EventFormDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  
  // Form state
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [category, setCategory] = React.useState<EventCategoryName>('festival');
  const [locality, setLocality] = React.useState('');
  const [venueName, setVenueName] = React.useState('');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [startTime, setStartTime] = React.useState('');
  const [endTime, setEndTime] = React.useState('');
  const [expectedAttendance, setExpectedAttendance] = React.useState('');
  const [impactRadius, setImpactRadius] = React.useState('');
  const [impactMultiplier, setImpactMultiplier] = React.useState('');
  const [ticketUrl, setTicketUrl] = React.useState('');
  const [websiteUrl, setWebsiteUrl] = React.useState('');
  const [organizer, setOrganizer] = React.useState('');
  const [tags, setTags] = React.useState('');

  // Load event data if editing
  React.useEffect(() => {
    if (event) {
      setName(event.name);
      setDescription(event.description || '');
      setCategory(event.category || 'festival');
      setLocality(event.locality || '');
      setVenueName(event.venue_name || '');
      setStartDate(event.start_date.split('T')[0]);
      setEndDate(event.end_date.split('T')[0]);
      setStartTime(event.start_time || '');
      setEndTime(event.end_time || '');
      setExpectedAttendance(event.expected_attendance?.toString() || '');
      setImpactRadius(event.impact_radius_meters.toString());
      setImpactMultiplier(event.impact_multiplier.toString());
      setTicketUrl(event.ticket_url || '');
      setWebsiteUrl(event.website_url || '');
      setOrganizer(event.organizer || '');
      setTags(event.tags?.join(', ') || '');
    } else {
      resetForm();
    }
  }, [event, open]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setCategory('festival');
    setLocality('');
    setVenueName('');
    setStartDate('');
    setEndDate('');
    setStartTime('');
    setEndTime('');
    setExpectedAttendance('');
    setImpactRadius('');
    setImpactMultiplier('');
    setTicketUrl('');
    setWebsiteUrl('');
    setOrganizer('');
    setTags('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Validate required fields
      if (!name || !category || !locality || !startDate || !endDate) {
        throw new Error('Please fill in all required fields');
      }

      // Validate dates
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        throw new Error('End date must be after start date');
      }

      // Get category defaults
      const { data: categoryData } = await supabase
        .from('event_categories')
        .select('*')
        .eq('name', category)
        .single();

      // Get coordinates from locality (try to find a bus stop in that locality)
      const { data: stopData } = await supabase
        .from('bus_stop_refs')
        .select('lat, lng')
        .eq('locality', locality)
        .not('lat', 'is', null)
        .not('lng', 'is', null)
        .limit(1)
        .single();

      // Prepare event data
      const eventData: Partial<Event> = {
        name: name.trim(),
        description: description.trim() || undefined,
        event_type: category,
        category,
        locality: locality.trim(),
        venue_name: venueName.trim() || undefined,
        lat: stopData?.lat,
        lng: stopData?.lng,
        start_date: new Date(startDate).toISOString(),
        end_date: new Date(endDate).toISOString(),
        start_time: startTime || undefined,
        end_time: endTime || undefined,
        is_multi_day: start.toDateString() !== end.toDateString(),
        is_recurring: false,
        expected_attendance: expectedAttendance ? parseInt(expectedAttendance) : undefined,
        attendance_source: 'estimated',
        attendance_confidence: 0.5,
        impact_radius_meters: impactRadius 
          ? parseInt(impactRadius) 
          : categoryData?.default_radius_meters || 500,
        impact_multiplier: impactMultiplier 
          ? parseFloat(impactMultiplier) 
          : categoryData?.default_impact_multiplier || 1.5,
        source: 'manual',
        ticket_url: ticketUrl.trim() || undefined,
        website_url: websiteUrl.trim() || undefined,
        organizer: organizer.trim() || undefined,
        tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        status: 'pending',
        verified: false
      };

      let result;
      if (event) {
        // Update existing event
        const { data, error: updateError } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', event.id)
          .select()
          .single();

        if (updateError) throw updateError;
        result = data;
      } else {
        // Create new event
        const { data, error: insertError } = await supabase
          .from('events')
          .insert(eventData)
          .select()
          .single();

        if (insertError) throw insertError;
        result = data;
      }

      // Success!
      if (onSuccess) {
        onSuccess(result);
      }
      
      onOpenChange(false);
      resetForm();

    } catch (err: any) {
      console.error('Error saving event:', err);
      setError(err.message || 'Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {event ? 'Edit Event' : 'Create New Event'}
          </DialogTitle>
          <DialogDescription>
            {event 
              ? 'Update event details and impact parameters'
              : 'Add a new event to the system'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Error Alert */}
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Basic Information
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Event Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Malta Jazz Festival"
                  required
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description of the event..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="category">Category *</Label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategoryName)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  required
                >
                  {EVENT_CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="organizer">Organizer</Label>
                <Input
                  id="organizer"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="Festivals Malta"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Location
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="locality">Locality *</Label>
                <Input
                  id="locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Valletta"
                  required
                />
              </div>

              <div>
                <Label htmlFor="venue">Venue</Label>
                <Input
                  id="venue"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="Pjazza Teatru Rjal"
                />
              </div>
            </div>
          </div>

          {/* Dates & Times */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Dates & Times</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="endDate">End Date *</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Impact Parameters */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Impact Parameters
            </h3>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="attendance">Expected Attendance</Label>
                <Input
                  id="attendance"
                  type="number"
                  value={expectedAttendance}
                  onChange={(e) => setExpectedAttendance(e.target.value)}
                  placeholder="15000"
                />
              </div>

              <div>
                <Label htmlFor="radius">Impact Radius (meters)</Label>
                <Input
                  id="radius"
                  type="number"
                  value={impactRadius}
                  onChange={(e) => setImpactRadius(e.target.value)}
                  placeholder="1000"
                />
              </div>

              <div>
                <Label htmlFor="multiplier">Impact Multiplier</Label>
                <Input
                  id="multiplier"
                  type="number"
                  step="0.1"
                  value={impactMultiplier}
                  onChange={(e) => setImpactMultiplier(e.target.value)}
                  placeholder="2.0"
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              Leave blank to use category defaults. Higher values = greater impact on nearby bus stops.
            </p>
          </div>

          {/* Additional Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Additional Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="ticketUrl">Ticket URL</Label>
                <Input
                  id="ticketUrl"
                  type="url"
                  value={ticketUrl}
                  onChange={(e) => setTicketUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div>
                <Label htmlFor="websiteUrl">Website URL</Label>
                <Input
                  id="websiteUrl"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="music, jazz, cultural"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
