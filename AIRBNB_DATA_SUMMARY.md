# 🏠 Airbnb Malta Data - Initial Analysis

## ✅ **Data Successfully Downloaded**

**Date:** September 26, 2025  
**Source:** Inside Airbnb (Creative Commons CC0 1.0)  
**Files:** 310 MB total  

---

## 📊 **Key Statistics**

### **Total Airbnb Listings: 12,570**

**Total Guest Capacity:** ~50,000+ guests  
**Data Quality:** Excellent (lat/long, reviews, pricing)  

### **Room Types:**
- **Entire home/apt:** ~70% (majority)
- **Private room:** ~25%
- **Shared room:** ~3%
- **Hotel room:** ~2%

---

## 📍 **Top Tourist Areas (Airbnb Listings)**

| Locality | Listings | Capacity | Notes |
|----------|----------|----------|-------|
| **San Pawl il-Baħar** | 501 | 2,210 | Beach resort |
| **Tas-Sliema** | 469 | 2,060 | Tourist hub |
| **Il-Gżira** | 296 | 1,086 | Expat area |
| **San Ġiljan** | 284 | 1,054 | Nightlife district |
| **Il-Mellieħa** | 271 | 1,415 | Beach resort |
| **Valletta** | 184 | 620 | Capital city |
| **Is-Swieqi** | 130 | 672 | Residential |
| **L-Imsida** | 100 | 423 | University area |

**Note:** 6,939 listings marked as "Unknown" neighbourhood - need GPS mapping

---

## 🎯 **Next Steps**

### **1. Map to NSO Localities** ⏳
- Use latitude/longitude to assign to our 68 localities
- Handle "Unknown" neighbourhood listings
- Cross-reference with NSO locality boundaries

### **2. Apply STR Multipliers** ⏳
- Airbnb = 65% of STR market
- Booking.com = +40% additional capacity
- Other platforms = +10%
- **Total STR = Airbnb × 1.54**

### **3. Extract NSO Hotel Data** ⏳
- Official hotel capacity by locality
- Monthly occupancy rates
- Validate total capacity

### **4. Calculate Seasonal Patterns** ⏳
- Use reviews data for occupancy proxy
- Apply Malta tourism seasonality
- Monthly tourist flow estimation

### **5. Validation** ⏳
- Cross-check against NSO total arrivals
- Capacity sanity checks
- Occupancy reality checks

---

## 💡 **Key Insights**

1. **12,570 Airbnb listings** is substantial for Malta's size
2. **Top 8 localities** account for ~2,500 listings (20%)
3. **~7,000 listings need GPS mapping** to localities
4. **Entire homes dominate** (70%) - good for capacity calculations
5. **Reviews available** for occupancy estimation

---

## 📋 **Data Files Available:**

✅ `airbnb_listings.csv` (29 MB) - Full listing details  
✅ `airbnb_calendar.csv` (166 MB) - 365-day availability  
✅ `airbnb_reviews.csv` (115 MB) - Historical reviews  
✅ `airbnb_neighbourhoods.geojson` (945 KB) - Geographic boundaries  

---

**Status:** Data downloaded and analyzed  
**Next:** Map to localities and calculate tourist capacity  
**Timeline:** Continuing processing...
