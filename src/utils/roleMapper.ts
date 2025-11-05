export interface RoleMapping {
  role: string;
  functionTitle: string;
  description?: string;
}

export class RoleMapper {
  /**
   * Map CSV designation to database role and function title
   */
  static mapDesignation(designation: string): RoleMapping {
    const normalized = designation.trim().toLowerCase();

    // Exact matches first
    const exactMappings: Record<string, RoleMapping> = {
      'mayor': { role: 'Mayor', functionTitle: 'Mayor' },
      'executive secretary': { role: 'Executive_Secretary', functionTitle: 'Executive Secretary' },
      'secretary': { role: 'Secretary', functionTitle: 'Secretary' },
      'administrator': { role: 'Administrator', functionTitle: 'Administrator' },
      'manager': { role: 'Manager', functionTitle: 'Manager' },
      'officer': { role: 'Officer', functionTitle: 'Officer' },
      'assistant': { role: 'Assistant', functionTitle: 'Assistant' },
      'coordinator': { role: 'Coordinator', functionTitle: 'Coordinator' },
      'director': { role: 'Director', functionTitle: 'Director' },
      'ceo': { role: 'CEO', functionTitle: 'CEO' },
      'president': { role: 'President', functionTitle: 'President' },
      'chairman': { role: 'Chairman', functionTitle: 'Chairman' },
      'chairperson': { role: 'Chairperson', functionTitle: 'Chairperson' },
      'member': { role: 'Member', functionTitle: 'Member' },
      'councilor': { role: 'Councilor', functionTitle: 'Councilor' },
      'councillor': { role: 'Councillor', functionTitle: 'Councillor' },
    };

    if (exactMappings[normalized]) {
      return exactMappings[normalized];
    }

    // Partial matches
    for (const [key, mapping] of Object.entries(exactMappings)) {
      if (normalized.includes(key)) {
        return mapping;
      }
    }

    // Special cases
    if (normalized.includes('executive') && normalized.includes('secretary')) {
      return { role: 'Executive_Secretary', functionTitle: 'Executive Secretary' };
    }

    if (normalized.includes('vice') && normalized.includes('president')) {
      return { role: 'Vice_President', functionTitle: 'Vice President' };
    }

    if (normalized.includes('deputy') && normalized.includes('mayor')) {
      return { role: 'Deputy_Mayor', functionTitle: 'Deputy Mayor' };
    }

    if (normalized.includes('assistant') && normalized.includes('secretary')) {
      return { role: 'Assistant_Secretary', functionTitle: 'Assistant Secretary' };
    }

    // Default fallback
    return {
      role: 'User',
      functionTitle: designation.trim(), // Keep original designation
      description: 'Custom designation - please verify role assignment',
    };
  }

  /**
   * Get all available role mappings for reference
   */
  static getAllMappings(): Record<string, RoleMapping> {
    return {
      'Mayor': { role: 'Mayor', functionTitle: 'Mayor' },
      'Executive Secretary': { role: 'Executive_Secretary', functionTitle: 'Executive Secretary' },
      'Secretary': { role: 'Secretary', functionTitle: 'Secretary' },
      'Administrator': { role: 'Administrator', functionTitle: 'Administrator' },
      'Manager': { role: 'Manager', functionTitle: 'Manager' },
      'Officer': { role: 'Officer', functionTitle: 'Officer' },
      'Assistant': { role: 'Assistant', functionTitle: 'Assistant' },
      'Coordinator': { role: 'Coordinator', functionTitle: 'Coordinator' },
      'Director': { role: 'Director', functionTitle: 'Director' },
      'CEO': { role: 'CEO', functionTitle: 'CEO' },
      'President': { role: 'President', functionTitle: 'President' },
      'Chairman': { role: 'Chairman', functionTitle: 'Chairman' },
      'Chairperson': { role: 'Chairperson', functionTitle: 'Chairperson' },
      'Member': { role: 'Member', functionTitle: 'Member' },
      'Councilor': { role: 'Councilor', functionTitle: 'Councilor' },
      'Councillor': { role: 'Councillor', functionTitle: 'Councillor' },
      'Vice President': { role: 'Vice_President', functionTitle: 'Vice President' },
      'Deputy Mayor': { role: 'Deputy_Mayor', functionTitle: 'Deputy Mayor' },
      'Assistant Secretary': { role: 'Assistant_Secretary', functionTitle: 'Assistant Secretary' },
    };
  }

  /**
   * Validate that a designation can be mapped
   */
  static isValidDesignation(designation: string): boolean {
    const mapping = this.mapDesignation(designation);
    return mapping.role !== 'User' || mapping.description === undefined;
  }

  /**
   * Get suggestions for similar designations
   */
  static getSuggestions(designation: string): string[] {
    const normalized = designation.toLowerCase().trim();
    const allMappings = this.getAllMappings();
    const suggestions: string[] = [];

    for (const [key, mapping] of Object.entries(allMappings)) {
      if (key.toLowerCase().includes(normalized) ||
          normalized.includes(key.toLowerCase())) {
        suggestions.push(key);
      }
    }

    // Add common variations
    if (normalized.includes('secretary')) {
      suggestions.push('Executive Secretary', 'Secretary', 'Assistant Secretary');
    }

    if (normalized.includes('mayor')) {
      suggestions.push('Mayor', 'Deputy Mayor');
    }

    if (normalized.includes('president')) {
      suggestions.push('President', 'Vice President');
    }

    return [...new Set(suggestions)].slice(0, 5); // Limit to 5 suggestions
  }
}
