/**
 * Admin Events Review Page
 * Review and approve/reject scraped events
 */

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Button } from '@/components/ui/button';

// Initialize Supabase client
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, XCircle, Clock, MapPin, Calendar, Users, ExternalLink } from 'lucide-react';
import type { Event } from '@/domain/entities/events';

export default function AdminEventsPage() {
  const [pendingEvents, setPendingEvents] = useState<Event[]>([]);
  const [approvedEvents, setApprovedEvents] = useState<Event[]>([]);
  const [rejectedEvents, setRejectedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      // Load pending events
      const { data: pending } = await supabase
        .from('events')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      // Load approved events
      const { data: approved } = await supabase
        .from('events')
        .select('*')
        .eq('status', 'approved')
        .order('start_date', { ascending: false })
        .limit(50);
      
      // Load rejected events
      const { data: rejected } = await supabase
        .from('events')
        .select('*')
        .eq('status', 'rejected')
        .order('created_at', { ascending: false})
        .limit(50);
      
      setPendingEvents(pending || []);
      setApprovedEvents(approved || []);
      setRejectedEvents(rejected || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const approveEvent = async (eventId: string) => {
    try {
      const { error } = await supabase
        .from('events')
        .update({
          status: 'approved',
          verified: true,
          verified_at: new Date().toISOString()
        })
        .eq('id', eventId);
      
      if (error) throw error;
      
      await loadEvents();
    } catch (error) {
      console.error('Error approving event:', error);
      alert('Failed to approve event');
    }
  };

  const rejectEvent = async (eventId: string, reason?: string) => {
    try {
      const { error } = await supabase
        .from('events')
        .update({
          status: 'rejected',
          rejection_reason: reason || 'Invalid or duplicate event'
        })
        .eq('id', eventId);
      
      if (error) throw error;
      
      await loadEvents();
    } catch (error) {
      console.error('Error rejecting event:', error);
      alert('Failed to reject event');
    }
  };

  const EventCard = ({ event }: { event: Event }) => {
    const [busStopCount, setBusStopCount] = useState<number>(0);
    const [maxBoost, setMaxBoost] = useState<number>(0);

    useEffect(() => {
      loadImpactData();
    }, [event.id]);

    const loadImpactData = async () => {
      const { data } = await supabase
        .from('event_stop_impacts')
        .select('impression_boost_pct')
        .eq('event_id', event.id);
      
      if (data) {
        setBusStopCount(data.length);
        setMaxBoost(Math.max(...data.map(d => d.impression_boost_pct || 0)));
      }
    };

    return (
      <Card className="mb-4">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CardTitle className="text-xl mb-2">{event.name}</CardTitle>
              <CardDescription className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="default">
                    {event.category}
                  </Badge>
                  <Badge variant="outline">{event.source}</Badge>
                </div>
              </CardDescription>
            </div>
            {event.status === 'pending' && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => approveEvent(event.id)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => rejectEvent(event.id)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <Calendar className="w-4 h-4 mt-0.5 text-muted-foreground" />
                <div>
                  <div className="font-medium">
                    {new Date(event.start_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>
                  {event.start_time && (
                    <div className="text-muted-foreground">{event.start_time}</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 text-sm">
                <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground" />
                <div>
                  <div className="font-medium">{event.venue_name}</div>
                  <div className="text-muted-foreground">{event.locality}</div>
                  {event.venue_address && (
                    <div className="text-xs text-muted-foreground">{event.venue_address}</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 text-sm">
                <Users className="w-4 h-4 mt-0.5 text-muted-foreground" />
                <div>
                  <div className="font-medium">
                    {event.expected_attendance?.toLocaleString()} expected
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {event.attendance_source} ({Math.round((event.attendance_confidence || 0) * 100)}% confidence)
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {busStopCount > 0 && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <div className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    Bus Stop Impact
                  </div>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {busStopCount} stops
                  </div>
                  <div className="text-xs text-blue-700 dark:text-blue-300">
                    Up to +{maxBoost}% impression boost
                  </div>
                </div>
              )}

              {event.lat && event.lng && (
                <div className="text-xs text-muted-foreground">
                  📍 {event.lat.toFixed(6)}, {event.lng.toFixed(6)}
                </div>
              )}

              {event.source_url && (
                <a
                  href={event.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  View original
                </a>
              )}
            </div>
          </div>

          {event.description && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground line-clamp-2">
                {event.description}
              </p>
            </div>
          )}

          {event.status === 'rejected' && event.rejection_reason && (
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
              <div className="text-sm font-medium text-red-900 dark:text-red-100">
                Rejection Reason
              </div>
              <div className="text-sm text-red-700 dark:text-red-300">
                {event.rejection_reason}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Clock className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Event Management</h1>
        <p className="text-muted-foreground">
          Review and approve events scraped from external sources
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="pending" className="relative">
            Pending
            {pendingEvents.length > 0 && (
              <Badge variant="default" className="ml-2 bg-red-600">
                {pendingEvents.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({approvedEvents.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({rejectedEvents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pendingEvents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium">No pending events</p>
                <p className="text-sm text-muted-foreground">
                  All events have been reviewed
                </p>
              </CardContent>
            </Card>
          ) : (
            <div>
              {pendingEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="approved">
          {approvedEvents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No approved events</p>
              </CardContent>
            </Card>
          ) : (
            <div>
              {approvedEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rejected">
          {rejectedEvents.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No rejected events</p>
              </CardContent>
            </Card>
          ) : (
            <div>
              {rejectedEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
