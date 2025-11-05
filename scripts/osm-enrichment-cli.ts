#!/usr/bin/env tsx
/**
 * OSM Enrichment CLI
 * 
 * Usage:
 *   npm run osm:queue-all        - Queue all 26 sites
 *   npm run osm:queue-stale      - Queue sites with old/missing data
 *   npm run osm:process          - Process pending jobs once
 *   npm run osm:start            - Start continuous processing
 *   npm run osm:stats            - Show job statistics
 *   npm run osm:cleanup          - Cleanup old jobs
 */

import { OSMJobQueueService } from '../src/services/OSMJobQueueService';

// Service will use environment variables from .env file
const service = new OSMJobQueueService();

async function main() {
  const command = process.argv[2];

  try {
    switch (command) {
      case 'queue-all':
        console.log('🚀 Queueing all sites for enrichment...');
        const allJobs = await service.queueAllSites(500);
        console.log(`✅ Queued ${allJobs.length} jobs`);
        break;

      case 'queue-stale':
        console.log('🔄 Queueing sites with stale data...');
        const staleJobs = await service.queueSitesNeedingEnrichment(180, 500);
        console.log(`✅ Queued ${staleJobs.length} jobs`);
        break;

      case 'process':
        console.log('⚙️  Processing pending jobs...');
        await service.processPendingJobs();
        console.log('✅ Processing complete');
        break;

      case 'start':
        console.log('🔁 Starting continuous processing...');
        console.log('Press Ctrl+C to stop');
        service.startProcessing();
        // Keep process alive
        await new Promise(() => {});
        break;

      case 'stats':
        console.log('📊 Job Statistics:');
        const stats = await service.getStatistics();
        console.log(`  Total: ${stats.total}`);
        console.log(`  Pending: ${stats.pending}`);
        console.log(`  Processing: ${stats.processing}`);
        console.log(`  Completed: ${stats.completed}`);
        console.log(`  Failed: ${stats.failed}`);
        console.log(`  Cancelled: ${stats.cancelled}`);
        break;

      case 'cleanup':
        console.log('🧹 Cleaning up old jobs...');
        const removed = await service.cleanup(30);
        console.log(`✅ Removed ${removed} old jobs`);
        break;

      case 'retry':
        console.log('🔄 Retrying failed jobs...');
        await service.retryFailedJobs();
        console.log('✅ Failed jobs reset to pending');
        break;

      default:
        console.log(`
OSM Enrichment CLI

Commands:
  queue-all     Queue all 26 sites for enrichment
  queue-stale   Queue sites with old/missing data (>180 days)
  process       Process pending jobs once
  start         Start continuous processing loop
  stats         Show job statistics
  cleanup       Cleanup old completed jobs (>30 days)
  retry         Retry failed jobs

Examples:
  npm run osm:queue-all
  npm run osm:process
  npm run osm:stats
        `);
        process.exit(1);
    }

    // Exit after command completes (except for 'start')
    if (command !== 'start') {
      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

main();
