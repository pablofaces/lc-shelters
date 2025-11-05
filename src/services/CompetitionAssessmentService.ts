// =====================================================
// COMPETITION ASSESSMENT SERVICE
// =====================================================
// Analyzes outdoor advertising competition, billboard saturation,
// and market positioning for bus stop locations
// =====================================================

export interface BillboardData {
  id: string;
  latitude: number;
  longitude: number;
  distance: number; // meters from target stop
  type: 'bus_stop' | 'roadside' | 'mall' | 'building' | 'other';
  size: 'small' | 'medium' | 'large' | 'spectacular';
  status: 'active' | 'inactive' | 'proposed';
  operator?: string;
  last_updated?: string;
}

export interface CompetitionAnalysis {
  stop_id: string;
  analysis_date: string;

  // Billboard saturation analysis
  billboard_density: {
    within_500m: number;
    within_1000m: number;
    within_2000m: number;
    density_score: number; // 0-100 (higher = more saturated)
  };

  // Direct competition
  direct_competitors: BillboardData[];

  // Market positioning
  market_position: {
    dominance_level: 'dominant' | 'strong' | 'moderate' | 'weak' | 'minimal';
    competitive_advantage: string[];
    vulnerability_factors: string[];
    recommended_strategy: string;
  };

  // Saturation impact on CPM
  saturation_impact: {
    cpm_adjustment: number; // multiplier 0.8-1.2
    reasoning: string[];
    market_maturity: 'emerging' | 'developing' | 'mature' | 'saturated';
  };

  // Opportunity assessment
  opportunity_score: number; // 0-100
  opportunity_factors: string[];
}

export class CompetitionAssessmentService {
  private readonly ANALYSIS_RADII = [500, 1000, 2000]; // meters

  /**
   * Assess competition for a bus stop location
   */
  async assessCompetition(
    stopId: string,
    latitude: number,
    longitude: number,
    existingBillboards: BillboardData[] = []
  ): Promise<CompetitionAnalysis> {
    console.log(`Assessing competition for bus stop ${stopId}`);

    // Get or simulate billboard data
    const billboardData = existingBillboards.length > 0
      ? existingBillboards
      : await this.getBillboardData(latitude, longitude);

    // Analyze billboard density
    const billboardDensity = this.analyzeBillboardDensity(billboardData, latitude, longitude);

    // Identify direct competitors
    const directCompetitors = this.identifyDirectCompetitors(billboardData, latitude, longitude);

    // Determine market position
    const marketPosition = this.determineMarketPosition(billboardDensity, directCompetitors);

    // Calculate saturation impact
    const saturationImpact = this.calculateSaturationImpact(billboardDensity, directCompetitors);

    // Assess opportunity
    const opportunityScore = this.calculateOpportunityScore(billboardDensity, marketPosition, saturationImpact);

    return {
      stop_id: stopId,
      analysis_date: new Date().toISOString(),
      billboard_density: billboardDensity,
      direct_competitors: directCompetitors,
      market_position: marketPosition,
      saturation_impact: saturationImpact,
      opportunity_score: opportunityScore,
      opportunity_factors: this.generateOpportunityFactors(marketPosition, saturationImpact),
    };
  }

  /**
   * Get billboard data (in production, this would query a database or API)
   */
  private async getBillboardData(centerLat: number, centerLng: number): Promise<BillboardData[]> {
    // Simulate billboard data for Malta
    // In production, this would query:
    // - Existing bus stop advertising inventory
    // - Roadside billboard databases
    // - Mall and building advertising
    // - Local authority advertising registers

    const billboards: BillboardData[] = [];
    const billboardCount = Math.floor(Math.random() * 20) + 5; // 5-25 billboards

    for (let i = 0; i < billboardCount; i++) {
      const distance = Math.random() * 2000; // 0-2000m
      const angle = Math.random() * 2 * Math.PI;
      const lat = centerLat + (distance * Math.cos(angle)) / 111320;
      const lng = centerLng + (distance * Math.sin(angle)) / (111320 * Math.cos(centerLat * Math.PI / 180));

      const types: BillboardData['type'][] = ['bus_stop', 'roadside', 'mall', 'building'];
      const sizes: BillboardData['size'][] = ['small', 'medium', 'large', 'spectacular'];

      billboards.push({
        id: `billboard_${i}`,
        latitude: lat,
        longitude: lng,
        distance: Math.round(distance),
        type: types[Math.floor(Math.random() * types.length)],
        size: sizes[Math.floor(Math.random() * sizes.length)],
        status: Math.random() > 0.1 ? 'active' : 'inactive',
        operator: ['Clear Channel', 'JCDecaux', 'Local Operator', 'Independent'][Math.floor(Math.random() * 4)],
        last_updated: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    return billboards;
  }

  /**
   * Analyze billboard density around the location
   */
  private analyzeBillboardDensity(billboards: BillboardData[], centerLat: number, centerLng: number): CompetitionAnalysis['billboard_density'] {
    let within500m = 0;
    let within1000m = 0;
    let within2000m = 0;

    billboards.forEach(billboard => {
      const distance = this.calculateDistance(centerLat, centerLng, billboard.latitude, billboard.longitude);
      if (distance <= 500) within500m++;
      if (distance <= 1000) within1000m++;
      if (distance <= 2000) within2000m++;
    });

    // Calculate density score (0-100)
    // Based on billboards per square km within 2km radius
    const areaKm2 = Math.PI * Math.pow(2, 2); // Area of 2km radius circle
    const billboardsPerKm2 = within2000m / areaKm2;

    // Malta outdoor advertising density benchmarks:
    // Low: < 2 billboards/km²
    // Medium: 2-5 billboards/km²
    // High: 5-10 billboards/km²
    // Saturated: > 10 billboards/km²

    let densityScore: number;
    if (billboardsPerKm2 < 2) densityScore = 20;
    else if (billboardsPerKm2 < 5) densityScore = 50;
    else if (billboardsPerKm2 < 10) densityScore = 75;
    else densityScore = 95;

    return {
      within_500m: within500m,
      within_1000m: within1000m,
      within_2000m: within2000m,
      density_score: densityScore,
    };
  }

  /**
   * Identify direct competitors (similar bus stop locations)
   */
  private identifyDirectCompetitors(billboards: BillboardData[], centerLat: number, centerLng: number): BillboardData[] {
    return billboards
      .filter(billboard => {
        const distance = this.calculateDistance(centerLat, centerLng, billboard.latitude, billboard.longitude);
        return billboard.type === 'bus_stop' && distance <= 1000 && billboard.status === 'active';
      })
      .sort((a, b) => {
        const distA = this.calculateDistance(centerLat, centerLng, a.latitude, a.longitude);
        const distB = this.calculateDistance(centerLat, centerLng, b.latitude, b.longitude);
        return distA - distB;
      })
      .slice(0, 10); // Top 10 closest competitors
  }

  /**
   * Determine market position based on density and competition
   */
  private determineMarketPosition(
    density: CompetitionAnalysis['billboard_density'],
    competitors: BillboardData[]
  ): CompetitionAnalysis['market_position'] {
    const { density_score } = density;
    const competitorCount = competitors.length;

    let dominance_level: CompetitionAnalysis['market_position']['dominance_level'];
    const competitive_advantage: string[] = [];
    const vulnerability_factors: string[] = [];
    let recommended_strategy: string;

    if (density_score < 30 && competitorCount < 3) {
      dominance_level = 'dominant';
      competitive_advantage.push('Low competition in the area');
      competitive_advantage.push('High potential for market capture');
      recommended_strategy = 'Aggressive market entry with premium positioning';
    } else if (density_score < 50 && competitorCount < 5) {
      dominance_level = 'strong';
      competitive_advantage.push('Moderate competition allows for strong positioning');
      competitive_advantage.push('Good balance of opportunity and competition');
      recommended_strategy = 'Balanced approach with competitive pricing';
    } else if (density_score < 70 && competitorCount < 8) {
      dominance_level = 'moderate';
      competitive_advantage.push('Established market with proven demand');
      vulnerability_factors.push('Moderate competition requires differentiation');
      recommended_strategy = 'Focus on unique selling propositions and quality');
    } else if (density_score < 85) {
      dominance_level = 'weak';
      vulnerability_factors.push('High competition in the area');
      vulnerability_factors.push('Need for strong differentiation strategy');
      recommended_strategy = 'Niche positioning or wait for market opportunities';
    } else {
      dominance_level = 'minimal';
      vulnerability_factors.push('Market saturation may limit opportunities');
      vulnerability_factors.push('High competition and low differentiation potential');
      recommended_strategy = 'Consider alternative locations or long-term holding strategy';
    }

    // Add size-based advantages
    const largeCompetitors = competitors.filter(c => c.size === 'large' || c.size === 'spectacular').length;
    if (largeCompetitors === 0) {
      competitive_advantage.push('No large-format competitors in immediate area');
    }

    return {
      dominance_level,
      competitive_advantage,
      vulnerability_factors,
      recommended_strategy,
    };
  }

  /**
   * Calculate how saturation impacts CPM pricing
   */
  private calculateSaturationImpact(
    density: CompetitionAnalysis['billboard_density'],
    competitors: BillboardData[]
  ): CompetitionAnalysis['saturation_impact'] {
    const { density_score } = density;
    const reasoning: string[] = [];

    let cpmAdjustment = 1.0;
    let marketMaturity: CompetitionAnalysis['saturation_impact']['market_maturity'];

    if (density_score < 30) {
      marketMaturity = 'emerging';
      cpmAdjustment = 1.1; // 10% premium for pioneering
      reasoning.push('Emerging market with low saturation');
      reasoning.push('Premium pricing opportunity due to first-mover advantage');
    } else if (density_score < 50) {
      marketMaturity = 'developing';
      cpmAdjustment = 1.05; // 5% premium
      reasoning.push('Developing market with growing competition');
      reasoning.push('Slight premium possible with strong positioning');
    } else if (density_score < 70) {
      marketMaturity = 'mature';
      cpmAdjustment = 1.0; // Market rate
      reasoning.push('Mature market with established competition');
      reasoning.push('Market-rate pricing appropriate for this segment');
    } else {
      marketMaturity = 'saturated';
      cpmAdjustment = 0.9; // 10% discount needed
      reasoning.push('Saturated market requires competitive positioning');
      reasoning.push('Price adjustment needed to compete effectively');
    }

    // Adjust for competitor quality
    const premiumCompetitors = competitors.filter(c => c.size === 'spectacular' || c.operator === 'Clear Channel').length;
    if (premiumCompetitors > 0) {
      reasoning.push('Presence of premium competitors may require quality differentiation');
    }

    return {
      cpm_adjustment: cpmAdjustment,
      reasoning,
      market_maturity,
    };
  }

  /**
   * Calculate opportunity score based on all factors
   */
  private calculateOpportunityScore(
    density: CompetitionAnalysis['billboard_density'],
    position: CompetitionAnalysis['market_position'],
    saturation: CompetitionAnalysis['saturation_impact']
  ): number {
    let score = 50; // Base score

    // Adjust for market position
    const positionMultipliers = {
      'dominant': 1.4,
      'strong': 1.2,
      'moderate': 1.0,
      'weak': 0.8,
      'minimal': 0.6,
    };
    score *= positionMultipliers[position.dominance_level];

    // Adjust for saturation (inverse relationship)
    score *= (1 - (density.density_score / 100) * 0.5 + 0.5); // 0.5 to 1.0 multiplier

    // Adjust for market maturity
    const maturityMultipliers = {
      'emerging': 1.2,
      'developing': 1.1,
      'mature': 1.0,
      'saturated': 0.8,
    };
    score *= maturityMultipliers[saturation.market_maturity];

    return Math.min(100, Math.max(0, Math.round(score)));
  }

  /**
   * Generate opportunity factors based on analysis
   */
  private generateOpportunityFactors(
    position: CompetitionAnalysis['market_position'],
    saturation: CompetitionAnalysis['saturation_impact']
  ): string[] {
    const factors: string[] = [];

    // Add advantages from market position
    position.competitive_advantage.forEach(advantage => {
      factors.push(`✓ ${advantage}`);
    });

    // Add market maturity insights
    switch (saturation.market_maturity) {
      case 'emerging':
        factors.push('✓ Emerging market with growth potential');
        break;
      case 'developing':
        factors.push('✓ Developing market with proven demand');
        break;
      case 'mature':
        factors.push('✓ Mature market with stable revenue');
        break;
      case 'saturated':
        factors.push('⚠ Saturated market requires strategic positioning');
        break;
    }

    // Add vulnerability factors as cautions
    position.vulnerability_factors.forEach(vulnerability => {
      factors.push(`⚠ ${vulnerability}`);
    });

    return factors;
  }

  /**
   * Calculate distance between two points
   */
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }
}
