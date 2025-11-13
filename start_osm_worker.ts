/**
 * OSM Enrichment Worker
 * Processes queued OSM enrichment jobs
 */

import { OSMJobQueueService } from './src/services/OSMJobQueueService';

async function main() {
  console.log('🚀 Starting OSM Enrichment Worker');
  console.log('═'.repeat(60));
  
  // Supabase configuration
  const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  
  if (!supabaseKey) {
    console.error('❌ VITE_SUPABASE_ANON_KEY environment variable is required');
    console.error('   Set it in your .env file or pass it as an environment variable');
    process.exit(1);
  }
  
  // Create service instance
  const service = new OSMJobQueueService({
    supabaseUrl,
    supabaseKey,
    maxConcurrentJobs: 5,
    processingIntervalMs: 5000 // Process every 5 seconds
  });
  
  // Get initial statistics
  const stats = await service.getStatistics();
  console.log('\n📊 Initial Queue Statistics:');
  console.log(`   Pending: ${stats.pending}`);
  console.log(`   Processing: ${stats.processing}`);
  console.log(`   Completed: ${stats.completed}`);
  console.log(`   Failed: ${stats.failed}`);
  console.log(`   Total: ${stats.total}`);
  
  if (stats.pending === 0) {
    console.log('\n✅ No pending jobs. Worker will monitor for new jobs.');
  } else {
    console.log(`\n🔄 Processing ${stats.pending} pending jobs...`);
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('Worker is running. Press Ctrl+C to stop.\n');
  
  // Start processing loop
  service.startProcessing();
  
  // Log statistics every 30 seconds
  setInterval(async () => {
    const currentStats = await service.getStatistics();
    console.log('\n📊 Progress Update:');
    console.log(`   Pending: ${currentStats.pending}`);
    console.log(`   Processing: ${currentStats.processing}`);
    console.log(`   Completed: ${currentStats.completed}`);
    console.log(`   Failed: ${currentStats.failed}`);
    
    const progress = ((currentStats.completed / currentStats.total) * 100).toFixed(1);
    console.log(`   Progress: ${progress}%`);
  }, 30000); // Every 30 seconds
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down worker...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Shutting down worker...');
  process.exit(0);
});

// Start the worker
main().catch((error) => {
  console.error('❌ Worker error:', error);
  process.exit(1);
});
