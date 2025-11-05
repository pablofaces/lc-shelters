# OpenStreetMap Asset Enrichment System - Master Roadmap

**Project Code:** OSM-ENRICH-2025  
**Status:** Planning → Development  
**Priority:** High (Faces NGO Strategic Initiative)  
**Target Completion:** 8 weeks from kickoff

---

## 📋 Executive Summary

Build a comprehensive location intelligence system that enriches site assets with contextual data from OpenStreetMap, TomTom traffic analytics, and public bus passenger flow data to create a powerful site evaluation platform for both installation prioritization and programmatic outdoor media trading.

---

## 🎯 Strategic Objectives

### Primary Goals
1. **Installation Intelligence** - Guide admin classification and priority scoring
2. **Asset Performance** - Enable data-driven site selection for outdoor media campaigns
3. **Programmatic Trading** - Support automated inventory trading with DSPs/SSPs
4. **Competitive Advantage** - Position Faces as data-driven outdoor media leader

### Success Metrics
- 100% of site locations enriched with OSM contextual data
- <2 second page load for site intelligence dashboard
- 95%+ accuracy in audience classification
- Integration-ready API for 3rd party platforms

---

## 🏗️ System Architecture Overview

### Existing Platform Components (Analysis Completed)
✅ **Traffic Priority System** - TomTom integration for vehicle traffic data  
✅ **Passenger Data** - Annual/monthly bus passenger statistics  
✅ **Site Evaluation** - Surveyor-submitted site assessments  
✅ **Priority Scoring** - Council (public service) & Faces (commercial) algorithms  
✅ **Bus Stop Reference Database** - 26 bus stop locations (expandable to full network)

### New Components (To Be Built)
🔨 **OSM Enrichment Service** - Python/Node.js API for Overpass queries  
🔨 **Location Intelligence Database** - Extended schema for contextual data  
🔨 **Site Intelligence Dashboard** - UI for comprehensive site analysis  
🔨 **API Management Interface** - Admin settings for external API integrations  
🔨 **Programmatic API** - RESTful endpoints for DSP/SSP integration

---

## 📚 Documentation Structure

This master roadmap references the following detailed specification documents:

### 1. **[01-integration-analysis.md](./01-integration-analysis.md)**
- Existing codebase analysis
- Integration points identification
- Data flow mapping
- Dependency assessment

### 2. **[02-database-schema.md](./02-database-schema.md)**
- Complete database structure
- Table relationships
- Indexes and performance optimization
- Migration strategy

### 3. **[03-osm-enrichment-service.md](./03-osm-enrichment-service.md)**
- OpenStreetMap Overpass API integration
- Data extraction algorithms
- Scoring and classification logic
- Caching and performance

### 4. **[04-api-specification.md](./04-api-specification.md)**
- RESTful API endpoints
- Request/response formats
- Authentication and authorization
- Rate limiting and quotas

### 5. **[05-ui-dashboard-design.md](./05-ui-dashboard-design.md)**
- Site Intelligence Dashboard layout
- Component specifications
- User workflows
- Responsive design patterns

### 6. **[06-admin-api-management.md](./06-admin-api-management.md)**
- API key management interface
- Configuration settings
- Usage monitoring
- Cost tracking

### 7. **[07-programmatic-integration.md](./07-programmatic-integration.md)**
- DSP/SSP integration standards
- Real-time inventory API
- Campaign matching logic
- Performance analytics

### 8. **[08-deployment-guide.md](./08-deployment-guide.md)**
- Infrastructure requirements
- Deployment checklist
- Monitoring and alerts
- Rollback procedures

---

## 🗓️ Implementation Phases

### **Phase 1: Foundation (Week 1-2)**
- [ ] Database schema design and migration
- [ ] OSM enrichment service core development
- [ ] Basic Overpass query implementation
- [ ] Data storage and retrieval

**Deliverables:** Working OSM data fetching, database structure ready

---

### **Phase 2: Intelligence Layer (Week 3-4)**
- [ ] Derived metrics calculation engine
- [ ] Audience classification algorithm
- [ ] Zone type detection logic
- [ ] Scoring system integration

**Deliverables:** Enriched data with intelligence scores

---

### **Phase 3: UI Development (Week 5-6)**
- [ ] Site Intelligence Dashboard components
- [ ] Integration with existing project detail pages
- [ ] Admin settings interface
- [ ] API management UI

**Deliverables:** Full UI for site intelligence viewing

---

### **Phase 4: API & Integration (Week 7-8)**
- [ ] Programmatic API endpoints
- [ ] DSP integration documentation
- [ ] Real-time inventory feed
- [ ] Performance testing and optimization

**Deliverables:** Production-ready APIs, documentation

---

## 🔗 Integration Points (Existing Platform)

### Database Tables (Verified ✅)
- `bus_stop_refs` - **26 bus stop locations** (primary reference data) ✅
- `potential_sites` - Site evaluation data (table exists, currently empty) ⚠️
- `site_traffic_data` - TomTom vehicle traffic (table exists, awaiting import) ⚠️
- `site_council_priority_scores` - Public service scoring (table exists) ✅
- `site_faces_priority_scores` - Commercial scoring (table exists) ✅
- `survey_data` - Surveyor field assessments (table exists) ✅
- `projects` - Active installation projects (table exists) ✅

**Note:** OSM enrichment should target the **26 locations in `bus_stop_refs`** as the initial dataset.

### Services/APIs (Verified ✅)
- `traffic-density-client.ts` - TomTom vehicle traffic integration ✅
- `faces-algorithm.ts` - Commercial priority scoring ✅
- `council-algorithm.ts` - Public service scoring ✅
- `ProjectRepository` - Project data management ✅
- `SiteRepository` - Site and traffic data ✅

### UI Components (Verified ✅)
- `ProjectDetail.tsx` - Main project page ✅
- `SiteEvaluationCard.tsx` - Evaluation display ✅
- `TrafficImportDashboard.tsx` - Traffic data management ✅

---

## 🎨 Data Presentation Strategy

### Hero Metrics (Per Site)
- Daily passengers, Daily vehicles, Premium tier
- Visibility score, Audience type, Zone classification

### Three-Column Dashboard Layout
1. **Audience & Traffic** - Passenger flow, vehicle traffic, dwell time
2. **Location Context** - Geographic info, POI analysis, connectivity
3. **Intelligence & Scoring** - Audience profile, site scores, campaign suitability

### Export Formats
- CSV for bulk analysis
- JSON API for programmatic trading
- Excel reports for stakeholders
- PDF site briefs for sales

---

## 🔐 Security & Access Control

### Role-Based Visibility
- **Faces NGO Staff** - Full access to all intelligence data
- **Local Councils** - Limited to public service scores
- **External APIs** - Token-based authentication only

### Data Privacy
- No personally identifiable passenger data
- Aggregated metrics only
- Compliance with Malta data protection laws

---

## 💰 Cost Considerations

### API Usage Costs
- OpenStreetMap Overpass API: **Free** (self-hosted or public instance)
- TomTom Traffic Density: **Already implemented** ✅
- Storage: Estimated 500MB-1GB for full enrichment data

### Performance Optimization
- Cache OSM data for 30 days (configurable)
- Batch processing for bulk enrichment
- Lazy loading for dashboard components
- CDN for static assets

---

## 📊 Success Criteria

### Technical Metrics
- [ ] All 26 sites enriched with OSM data (Phase 1)
- [ ] System architecture validated for scaling to 2000+ sites
- [ ] <500ms average API response time
- [ ] 99.9% uptime for enrichment service
- [ ] Zero data loss in migrations

### Business Metrics
- [ ] 90%+ stakeholder satisfaction with intelligence data
- [ ] 50% reduction in site evaluation time
- [ ] Programmatic API ready for partner integration
- [ ] Measurable improvement in campaign targeting accuracy

---

## 🚀 Next Steps

1. **Review & Approval** - Stakeholder sign-off on roadmap
2. **Kickoff Meeting** - Align team on timeline and responsibilities
3. **Phase 1 Start** - Begin database schema development
4. **Weekly Checkpoints** - Progress reviews and adjustments

---

## 📞 Project Contacts

**Technical Lead:** [Assign]  
**Product Owner:** Faces NGO Management  
**Stakeholders:** Local Councils, Faces Commercial Team  

---

**Last Updated:** 2025-10-31  
**Next Review:** Weekly (every Friday)  
**Version:** 1.0.0
