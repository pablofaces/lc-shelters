/**
 * Scraper Orchestrator
 * Coordinates all event scrapers
 */

import { showsHappeningScraper } from './scrapers/ShowsHappeningScraper';
import { visitMaltaScraper } from './scrapers/VisitMaltaScraper';
import { entertainmentScraper } from './scrapers/EntertainmentScraper';

interface OrchestratorResult {
  total_scrapers: number;
  successful: number;
  failed: number;
  total_events_found: number;
  total_new_events: number;
  total_updated_events: number;
  results: Array<{
    scraper: string;
    status: 'success' | 'failed';
    events_found: number;
    new_events: number;
    updated_events: number;
    error?: string;
  }>;
}

export class ScraperOrchestrator {
  
  /**
   * Run all scrapers
   */
  async runAll(): Promise<OrchestratorResult> {
    console.log('🚀 SCRAPER ORCHESTRATOR - STARTING\n');
    console.log('='.repeat(60));
    console.log('\n');
    
    const result: OrchestratorResult = {
      total_scrapers: 0,
      successful: 0,
      failed: 0,
      total_events_found: 0,
      total_new_events: 0,
      total_updated_events: 0,
      results: []
    };
    
    // List of scrapers to run
    const scrapers = [
      { name: 'ShowsHappening', scraper: showsHappeningScraper },
      { name: 'VisitMalta', scraper: visitMaltaScraper },
      { name: 'Entertainment', scraper: entertainmentScraper }
    ];
    
    result.total_scrapers = scrapers.length;
    
    // Run each scraper
    for (const { name, scraper } of scrapers) {
      try {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`🌐 Running ${name} scraper...`);
        console.log(`${'='.repeat(60)}\n`);
        
        const scrapeResult = await scraper.scrapeEvents();
        
        result.results.push({
          scraper: name,
          status: 'success',
          events_found: scrapeResult.total_found,
          new_events: scrapeResult.new_events,
          updated_events: scrapeResult.updated_events
        });
        
        result.successful++;
        result.total_events_found += scrapeResult.total_found;
        result.total_new_events += scrapeResult.new_events;
        result.total_updated_events += scrapeResult.updated_events;
        
        console.log(`✅ ${name} completed successfully\n`);
        
      } catch (error: any) {
        console.error(`❌ ${name} failed: ${error.message}\n`);
        
        result.results.push({
          scraper: name,
          status: 'failed',
          events_found: 0,
          new_events: 0,
          updated_events: 0,
          error: error.message
        });
        
        result.failed++;
      }
    }
    
    // Print summary
    this.printSummary(result);
    
    return result;
  }
  
  /**
   * Run specific scraper
   */
  async runScraper(scraperName: string): Promise<void> {
    console.log(`🌐 Running ${scraperName} scraper...\n`);
    
    switch (scraperName.toLowerCase()) {
      case 'showshappening':
        await showsHappeningScraper.scrapeEvents();
        break;
      // case 'visitmalta':
      //   await visitMaltaScraper.scrapeEvents();
      //   break;
      // case 'entertainment':
      //   await entertainmentScraper.scrapeEvents();
      //   break;
      default:
        throw new Error(`Unknown scraper: ${scraperName}`);
    }
  }
  
  /**
   * Print summary
   */
  private printSummary(result: OrchestratorResult): void {
    console.log('\n');
    console.log('='.repeat(60));
    console.log('📊 ORCHESTRATOR SUMMARY');
    console.log('='.repeat(60));
    console.log(`\nScrapers run: ${result.total_scrapers}`);
    console.log(`Successful: ${result.successful}`);
    console.log(`Failed: ${result.failed}`);
    console.log(`\nTotal events found: ${result.total_events_found}`);
    console.log(`New events created: ${result.total_new_events}`);
    console.log(`Existing events updated: ${result.total_updated_events}`);
    
    console.log('\n' + '-'.repeat(60));
    console.log('SCRAPER DETAILS:');
    console.log('-'.repeat(60));
    
    result.results.forEach(r => {
      const icon = r.status === 'success' ? '✅' : '❌';
      console.log(`\n${icon} ${r.scraper}`);
      if (r.status === 'success') {
        console.log(`   Found: ${r.events_found}`);
        console.log(`   New: ${r.new_events}`);
        console.log(`   Updated: ${r.updated_events}`);
      } else {
        console.log(`   Error: ${r.error}`);
      }
    });
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ ORCHESTRATOR COMPLETE');
    console.log('='.repeat(60));
    console.log('\n');
  }
}

// Export singleton instance
export const scraperOrchestrator = new ScraperOrchestrator();
