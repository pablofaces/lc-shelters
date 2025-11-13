# 📅 EVENTS CALENDAR - ENHANCED PLAN WITH MANUAL UI

**Budget:** €3,500 (was €3,000)  
**Timeline:** 3-4 weeks  
**Impact:** Traffic spikes + Campaign attractiveness

---

## 🎯 **TWO TYPES OF EVENTS**

### **Type 1: Traffic Events** 🚗
**Impact:** Physical traffic increase at location  
**Examples:** Festivals, concerts, sports, festas  
**Effect:** Multiply impression calculations (1.5x - 3.0x)  
**Source:** Automated scraping

### **Type 2: Campaign Events** 🎯
**Impact:** Advertising attractiveness/relevance  
**Examples:** Mother's Day, Father's Day, Valentine's, Black Friday  
**Effect:** Increase campaign value, no traffic change  
**Source:** Manual entry + calendar templates

---

## 📊 **ENHANCED DATABASE SCHEMA**

```sql
-- Enhanced events table
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Basic info
  name TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL, -- festival, concert, sports, religious, market, campaign
  category TEXT, -- music, food, culture, sports, commercial, seasonal
  
  -- Event classification
  event_impact_type TEXT NOT NULL, -- 'traffic', 'campaign', 'both'
  
  -- Traffic impact (for traffic events)
  affects_traffic BOOLEAN DEFAULT true,
  expected_attendance INTEGER,
  affected_radius_meters INTEGER DEFAULT 500,
  traffic_multiplier DECIMAL(4,2), -- 1.5 = +50% traffic
  
  -- Campaign impact (for campaign events)
  affects_campaigns BOOLEAN DEFAULT false,
  campaign_relevance_score DECIMAL(3,2), -- 0-1, how relevant for campaigns
  target_demographics TEXT[], -- ['families', 'women', 'men', 'youth', etc.]
  relevant_categories TEXT[], -- ['retail', 'food', 'automotive', etc.]
  
  -- Location (optional for campaign events)
  location GEOGRAPHY(POINT),
  venue_name TEXT,
  locality TEXT,
  address TEXT,
  is_nationwide BOOLEAN DEFAULT false, -- e.g., Mother's Day affects all stops
  
  -- Timing
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_hours INTEGER,
  is_multi_day BOOLEAN DEFAULT false,
  is_recurring BOOLEAN DEFAULT false, -- e.g., every year
  recurrence_rule TEXT, -- RRULE format for recurring events
  
  -- Source
  source TEXT NOT NULL, -- visitmalta, showshappening, manual, template
  source_url TEXT,
  source_id TEXT,
  
  -- Manual entry metadata
  created_by UUID REFERENCES auth.users(id),
  is_manual BOOLEAN DEFAULT false,
  verified BOOLEAN DEFAULT false,
  
  -- Metadata
  image_url TEXT,
  ticket_price_min DECIMAL(10,2),
  ticket_price_max DECIMAL(10,2),
  is_free BOOLEAN DEFAULT false,
  
  -- Status
  status TEXT DEFAULT 'confirmed', -- confirmed, cancelled, postponed, draft
  last_verified TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT events_name_start_time_key UNIQUE (name, start_time)
);

-- Campaign event templates (pre-defined recurring events)
CREATE TABLE event_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Template info
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  event_type TEXT NOT NULL,
  category TEXT,
  
  -- Impact settings
  event_impact_type TEXT NOT NULL,
  affects_traffic BOOLEAN DEFAULT false,
  affects_campaigns BOOLEAN DEFAULT true,
  campaign_relevance_score DECIMAL(3,2),
  target_demographics TEXT[],
  relevant_categories TEXT[],
  
  -- Recurrence (e.g., "second Sunday of May")
  recurrence_rule TEXT NOT NULL,
  duration_days INTEGER DEFAULT 1,
  
  -- Metadata
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pre-populate with common campaign events
INSERT INTO event_templates (name, event_type, category, event_impact_type, affects_campaigns, campaign_relevance_score, target_demographics, relevant_categories, recurrence_rule) VALUES
('Mother''s Day', 'campaign', 'seasonal', 'campaign', true, 0.95, ARRAY['families', 'women'], ARRAY['retail', 'food', 'jewelry', 'flowers'], 'FREQ=YEARLY;BYMONTH=5;BYDAY=2SU'),
('Father''s Day', 'campaign', 'seasonal', 'campaign', true, 0.90, ARRAY['families', 'men'], ARRAY['retail', 'automotive', 'electronics', 'sports'], 'FREQ=YEARLY;BYMONTH=6;BYDAY=3SU'),
('Valentine''s Day', 'campaign', 'seasonal', 'campaign', true, 0.95, ARRAY['couples', 'youth'], ARRAY['retail', 'food', 'jewelry', 'entertainment'], 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=14'),
('Black Friday', 'campaign', 'commercial', 'campaign', true, 1.0, ARRAY['all'], ARRAY['retail', 'electronics', 'fashion'], 'FREQ=YEARLY;BYMONTH=11;BYDAY=-1FR'),
('Cyber Monday', 'campaign', 'commercial', 'campaign', true, 0.85, ARRAY['all'], ARRAY['retail', 'electronics', 'online'], 'FREQ=YEARLY;BYMONTH=11;BYDAY=-1MO+1'),
('Christmas Season', 'campaign', 'seasonal', 'campaign', true, 1.0, ARRAY['all'], ARRAY['retail', 'food', 'entertainment'], 'FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=1'),
('New Year', 'campaign', 'seasonal', 'campaign', true, 0.80, ARRAY['all'], ARRAY['entertainment', 'food', 'hospitality'], 'FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=1'),
('Back to School', 'campaign', 'seasonal', 'campaign', true, 0.90, ARRAY['families', 'students'], ARRAY['retail', 'education', 'fashion'], 'FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=1'),
('Summer Holiday Start', 'campaign', 'seasonal', 'campaign', true, 0.85, ARRAY['families', 'tourists'], ARRAY['tourism', 'entertainment', 'food'], 'FREQ=YEARLY;BYMONTH=7;BYMONTHDAY=1'),
('Easter', 'campaign', 'seasonal', 'both', true, 0.90, ARRAY['families', 'religious'], ARRAY['retail', 'food', 'tourism'], 'FREQ=YEARLY;BYEASTER=0');

-- Campaign suitability scores (for matching campaigns to events)
CREATE TABLE campaign_event_suitability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  campaign_category TEXT NOT NULL, -- retail, food, automotive, etc.
  suitability_score DECIMAL(3,2) NOT NULL, -- 0-1
  reasoning TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT campaign_event_suitability_unique UNIQUE (event_id, campaign_category)
);
```

---

## 🎨 **MANUAL EVENT MANAGEMENT UI**

### **Admin Dashboard: Events Management**

```typescript
// src/pages/admin/EventsManagement.tsx

export function EventsManagement() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Events Calendar</h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowTemplates(true)}>
            <Calendar className="w-4 h-4 mr-2" />
            Generate from Templates
          </Button>
          <Button onClick={() => setShowAddEvent(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Manual Event
          </Button>
        </div>
      </div>
      
      {/* Tabs */}
      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming Events</TabsTrigger>
          <TabsTrigger value="traffic">Traffic Events</TabsTrigger>
          <TabsTrigger value="campaign">Campaign Events</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>
        
        <TabsContent value="upcoming">
          <EventsList filter="upcoming" />
        </TabsContent>
        
        <TabsContent value="traffic">
          <EventsList filter="traffic" />
        </TabsContent>
        
        <TabsContent value="campaign">
          <EventsList filter="campaign" />
        </TabsContent>
        
        <TabsContent value="templates">
          <EventTemplatesList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

### **Add/Edit Event Form**

```typescript
// src/components/events/EventForm.tsx

export function EventForm({ event, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    eventType: 'campaign',
    category: '',
    eventImpactType: 'campaign', // traffic, campaign, both
    
    // Traffic impact
    affectsTraffic: false,
    expectedAttendance: null,
    affectedRadius: 500,
    trafficMultiplier: 1.0,
    
    // Campaign impact
    affectsCampaigns: true,
    campaignRelevanceScore: 0.8,
    targetDemographics: [],
    relevantCategories: [],
    
    // Location
    location: null,
    venueName: '',
    locality: '',
    isNationwide: false,
    
    // Timing
    startTime: new Date(),
    endTime: null,
    isRecurring: false,
    recurrenceRule: '',
    
    // Status
    status: 'confirmed'
  });
  
  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {event ? 'Edit Event' : 'Add New Event'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="font-semibold">Basic Information</h3>
            
            <div>
              <Label>Event Name *</Label>
              <Input
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="e.g., Mother's Day 2025"
                required
              />
            </div>
            
            <div>
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                placeholder="Brief description of the event..."
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Event Type *</Label>
                <Select
                  value={formData.eventType}
                  onValueChange={v => setFormData({...formData, eventType: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="festival">Festival</SelectItem>
                    <SelectItem value="concert">Concert</SelectItem>
                    <SelectItem value="sports">Sports</SelectItem>
                    <SelectItem value="religious">Religious</SelectItem>
                    <SelectItem value="campaign">Campaign/Seasonal</SelectItem>
                    <SelectItem value="market">Market</SelectItem>
                    <SelectItem value="conference">Conference</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={v => setFormData({...formData, category: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="music">Music</SelectItem>
                    <SelectItem value="food">Food</SelectItem>
                    <SelectItem value="culture">Culture</SelectItem>
                    <SelectItem value="sports">Sports</SelectItem>
                    <SelectItem value="seasonal">Seasonal</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          
          {/* Impact Type */}
          <div className="space-y-4">
            <h3 className="font-semibold">Impact Type</h3>
            
            <RadioGroup
              value={formData.eventImpactType}
              onValueChange={v => setFormData({...formData, eventImpactType: v})}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="traffic" id="traffic" />
                <Label htmlFor="traffic" className="font-normal">
                  <div>
                    <div className="font-medium">Traffic Event</div>
                    <div className="text-sm text-muted-foreground">
                      Physical event that increases foot/vehicle traffic
                    </div>
                  </div>
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="campaign" id="campaign" />
                <Label htmlFor="campaign" className="font-normal">
                  <div>
                    <div className="font-medium">Campaign Event</div>
                    <div className="text-sm text-muted-foreground">
                      Seasonal/commercial event that affects advertising attractiveness
                    </div>
                  </div>
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="both" id="both" />
                <Label htmlFor="both" className="font-normal">
                  <div>
                    <div className="font-medium">Both</div>
                    <div className="text-sm text-muted-foreground">
                      Affects both traffic and campaign attractiveness
                    </div>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>
          
          {/* Traffic Impact Settings */}
          {(formData.eventImpactType === 'traffic' || formData.eventImpactType === 'both') && (
            <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
              <h3 className="font-semibold">Traffic Impact Settings</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Expected Attendance</Label>
                  <Input
                    type="number"
                    value={formData.expectedAttendance || ''}
                    onChange={e => setFormData({...formData, expectedAttendance: parseInt(e.target.value)})}
                    placeholder="e.g., 5000"
                  />
                </div>
                
                <div>
                  <Label>Affected Radius (meters)</Label>
                  <Input
                    type="number"
                    value={formData.affectedRadius}
                    onChange={e => setFormData({...formData, affectedRadius: parseInt(e.target.value)})}
                  />
                </div>
              </div>
              
              <div>
                <Label>Traffic Multiplier</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    value={[formData.trafficMultiplier]}
                    onValueChange={([v]) => setFormData({...formData, trafficMultiplier: v})}
                    min={1.0}
                    max={3.0}
                    step={0.1}
                    className="flex-1"
                  />
                  <span className="font-mono w-12">{formData.trafficMultiplier.toFixed(1)}x</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  1.0 = no change, 2.0 = double traffic, 3.0 = triple traffic
                </p>
              </div>
            </div>
          )}
          
          {/* Campaign Impact Settings */}
          {(formData.eventImpactType === 'campaign' || formData.eventImpactType === 'both') && (
            <div className="space-y-4 p-4 border rounded-lg bg-green-50">
              <h3 className="font-semibold">Campaign Impact Settings</h3>
              
              <div>
                <Label>Campaign Relevance Score</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    value={[formData.campaignRelevanceScore]}
                    onValueChange={([v]) => setFormData({...formData, campaignRelevanceScore: v})}
                    min={0}
                    max={1}
                    step={0.05}
                    className="flex-1"
                  />
                  <span className="font-mono w-12">{(formData.campaignRelevanceScore * 100).toFixed(0)}%</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  How relevant is this event for advertising campaigns?
                </p>
              </div>
              
              <div>
                <Label>Target Demographics</Label>
                <MultiSelect
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'families', label: 'Families' },
                    { value: 'women', label: 'Women' },
                    { value: 'men', label: 'Men' },
                    { value: 'youth', label: 'Youth (18-25)' },
                    { value: 'seniors', label: 'Seniors (65+)' },
                    { value: 'couples', label: 'Couples' },
                    { value: 'students', label: 'Students' },
                    { value: 'tourists', label: 'Tourists' },
                    { value: 'religious', label: 'Religious' }
                  ]}
                  value={formData.targetDemographics}
                  onChange={v => setFormData({...formData, targetDemographics: v})}
                  placeholder="Select demographics..."
                />
              </div>
              
              <div>
                <Label>Relevant Campaign Categories</Label>
                <MultiSelect
                  options={[
                    { value: 'retail', label: 'Retail' },
                    { value: 'food', label: 'Food & Beverage' },
                    { value: 'automotive', label: 'Automotive' },
                    { value: 'electronics', label: 'Electronics' },
                    { value: 'fashion', label: 'Fashion' },
                    { value: 'jewelry', label: 'Jewelry' },
                    { value: 'flowers', label: 'Flowers & Gifts' },
                    { value: 'entertainment', label: 'Entertainment' },
                    { value: 'tourism', label: 'Tourism' },
                    { value: 'hospitality', label: 'Hospitality' },
                    { value: 'education', label: 'Education' },
                    { value: 'sports', label: 'Sports' },
                    { value: 'online', label: 'Online/E-commerce' }
                  ]}
                  value={formData.relevantCategories}
                  onChange={v => setFormData({...formData, relevantCategories: v})}
                  placeholder="Select categories..."
                />
              </div>
            </div>
          )}
          
          {/* Location */}
          <div className="space-y-4">
            <h3 className="font-semibold">Location</h3>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={formData.isNationwide}
                onCheckedChange={v => setFormData({...formData, isNationwide: v})}
                id="nationwide"
              />
              <Label htmlFor="nationwide" className="font-normal">
                Nationwide event (affects all stops equally)
              </Label>
            </div>
            
            {!formData.isNationwide && (
              <>
                <div>
                  <Label>Venue/Location Name</Label>
                  <Input
                    value={formData.venueName}
                    onChange={e => setFormData({...formData, venueName: e.target.value})}
                    placeholder="e.g., Granaries, Floriana"
                  />
                </div>
                
                <div>
                  <Label>Locality</Label>
                  <Input
                    value={formData.locality}
                    onChange={e => setFormData({...formData, locality: e.target.value})}
                    placeholder="e.g., Floriana"
                  />
                </div>
                
                <div>
                  <Label>Coordinates (optional)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="Latitude" />
                    <Input placeholder="Longitude" />
                  </div>
                </div>
              </>
            )}
          </div>
          
          {/* Timing */}
          <div className="space-y-4">
            <h3 className="font-semibold">Timing</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Date & Time *</Label>
                <Input
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={e => setFormData({...formData, startTime: e.target.value})}
                  required
                />
              </div>
              
              <div>
                <Label>End Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={e => setFormData({...formData, endTime: e.target.value})}
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={formData.isRecurring}
                onCheckedChange={v => setFormData({...formData, isRecurring: v})}
                id="recurring"
              />
              <Label htmlFor="recurring" className="font-normal">
                Recurring event (e.g., annual)
              </Label>
            </div>
            
            {formData.isRecurring && (
              <div>
                <Label>Recurrence Rule</Label>
                <Input
                  value={formData.recurrenceRule}
                  onChange={e => setFormData({...formData, recurrenceRule: e.target.value})}
                  placeholder="e.g., FREQ=YEARLY;BYMONTH=5;BYDAY=2SU"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Use iCalendar RRULE format
                </p>
              </div>
            )}
          </div>
          
          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {event ? 'Update Event' : 'Create Event'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 🎯 **HOW CAMPAIGN EVENTS WORK**

### **1. Campaign Suitability Scoring**

When a client creates a campaign, the system suggests optimal timing:

```typescript
// src/services/CampaignEventMatchingService.ts

export async function getCampaignEventSuitability(
  campaignCategory: string,
  startDate: Date,
  endDate: Date
): Promise<EventSuitability[]> {
  // Get events in date range
  const events = await getEventsInRange(startDate, endDate);
  
  // Filter to campaign events
  const campaignEvents = events.filter(e => e.affectsCampaigns);
  
  // Calculate suitability for each event
  return campaignEvents.map(event => {
    const score = calculateSuitabilityScore(event, campaignCategory);
    
    return {
      event,
      suitabilityScore: score,
      reasoning: generateReasoning(event, campaignCategory, score),
      recommendedAction: score > 0.7 ? 'highly_recommended' : 
                        score > 0.5 ? 'recommended' : 
                        'consider'
    };
  }).sort((a, b) => b.suitabilityScore - a.suitabilityScore);
}

function calculateSuitabilityScore(
  event: Event,
  campaignCategory: string
): number {
  let score = event.campaignRelevanceScore;
  
  // Boost if category matches
  if (event.relevantCategories.includes(campaignCategory)) {
    score *= 1.3;
  }
  
  // Cap at 1.0
  return Math.min(1.0, score);
}
```

---

### **2. Campaign Planner UI**

```typescript
// In campaign creation form

export function CampaignPlanner() {
  const { data: eventSuggestions } = useQuery({
    queryKey: ['event-suggestions', campaignCategory, dateRange],
    queryFn: () => getCampaignEventSuitability(campaignCategory, startDate, endDate)
  });
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recommended Event Timing</CardTitle>
        <CardDescription>
          These events may increase campaign effectiveness
        </CardDescription>
      </CardHeader>
      <CardContent>
        {eventSuggestions?.map(suggestion => (
          <div key={suggestion.event.id} className="flex items-center justify-between p-4 border rounded-lg mb-2">
            <div>
              <div className="font-medium">{suggestion.event.name}</div>
              <div className="text-sm text-muted-foreground">
                {format(suggestion.event.startTime, 'PPP')}
              </div>
              <div className="text-sm mt-1">{suggestion.reasoning}</div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={
                suggestion.recommendedAction === 'highly_recommended' ? 'default' :
                suggestion.recommendedAction === 'recommended' ? 'secondary' :
                'outline'
              }>
                {(suggestion.suitabilityScore * 100).toFixed(0)}% match
              </Badge>
              <Button size="sm" onClick={() => adjustCampaignDates(suggestion.event)}>
                Align Campaign
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
```

---

### **3. Example: Mother's Day Campaign**

**Scenario:** Flower shop wants to advertise

**System suggests:**
- **Event:** Mother's Day (May 11, 2025)
- **Suitability:** 95% (flowers category + families demographic)
- **Recommendation:** "Highly recommended - Peak demand for flowers"
- **Suggested dates:** May 4-11 (week leading up)
- **Premium pricing:** 1.5x normal rates (high demand)

---

## 💰 **UPDATED BUDGET**

| Item | Cost | Notes |
|------|------|-------|
| Development (12 days) | €2,400 | +2 days for UI |
| Manual UI Development | €600 | Event form + management |
| Tools & Infrastructure | €200 | Same |
| Testing & QA | €300 | Same |
| **TOTAL** | **€3,500** | **+€500 from original** |

---

## 📅 **UPDATED TIMELINE**

**Week 1:** Database + Framework + VisitMalta  
**Week 2:** Other scrapers + Impact calculator  
**Week 3:** Manual UI + Campaign matching  
**Week 4:** Integration + Testing + Templates

**Total:** 4 weeks (was 3)

---

## ✅ **DELIVERABLES**

### **Automated:**
- ✅ Scrape 800+ traffic events/year
- ✅ Auto-calculate traffic impact
- ✅ Daily updates

### **Manual:**
- ✅ Admin UI to add/edit events
- ✅ Pre-loaded campaign event templates
- ✅ Recurring event support
- ✅ Campaign suitability matching

### **Both:**
- ✅ Traffic events affect impressions
- ✅ Campaign events affect pricing/recommendations
- ✅ Combined events (e.g., Christmas) do both

---

## 🎯 **RECOMMENDATION**

**✅ APPROVE ENHANCED PLAN**

**Why:**
- Manual UI adds huge flexibility
- Campaign events are valuable for sales
- Only €500 more, 1 week longer
- Complete solution vs partial

**Budget:** €3,500  
**Timeline:** 4 weeks  
**Value:** High (traffic + campaign optimization)

---

**Approve enhanced plan with manual UI?**
