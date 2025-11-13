/**
 * Master Automation Script
 * Runs the complete pipeline from scraping to database import
 * 
 * Steps:
 * 1. Scrape all routes and stops
 * 2. Import to database
 * 3. Calculate times for secondary stops
 * 4. Generate final report
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';

const execAsync = promisify(exec);

interface PipelineStep {
  name: string;
  script: string;
  description: string;
  estimatedTime: string;
}

const pipeline: PipelineStep[] = [
  {
    name: 'Scrape Routes',
    script: 'npx tsx scripts/scrape-all-routes-complete.ts',
    description: 'Scrape all routes and stops from Transport Malta website',
    estimatedTime: '30-45 minutes'
  },
  {
    name: 'Import Data',
    script: 'npx tsx scripts/import-scraped-data.ts',
    description: 'Import scraped data to database',
    estimatedTime: '5-10 minutes'
  },
  {
    name: 'Calculate Times',
    script: 'npx tsx scripts/calculate-all-times.ts',
    description: 'Calculate estimated times for secondary stops',
    estimatedTime: '15-30 minutes'
  }
];

async function runPipeline() {
  console.log('🚀 STARTING FULL AUTOMATION PIPELINE\n');
  console.log('='.repeat(80));
  console.log('This will:');
  pipeline.forEach((step, i) => {
    console.log(`${i + 1}. ${step.name} - ${step.description}`);
    console.log(`   Estimated time: ${step.estimatedTime}`);
  });
  console.log('='.repeat(80));
  console.log('\n⏱️  Total estimated time: 50-85 minutes\n');

  const startTime = Date.now();
  const results: Array<{step: string, success: boolean, duration: number, error?: string}> = [];

  for (let i = 0; i < pipeline.length; i++) {
    const step = pipeline[i];
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📍 STEP ${i + 1}/${pipeline.length}: ${step.name}`);
    console.log(`${'='.repeat(80)}\n`);

    const stepStart = Date.now();

    try {
      const { stdout, stderr } = await execAsync(step.script, {
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      });

      console.log(stdout);
      if (stderr) console.error(stderr);

      const duration = (Date.now() - stepStart) / 1000;
      results.push({
        step: step.name,
        success: true,
        duration
      });

      console.log(`\n✅ ${step.name} completed in ${duration.toFixed(0)}s\n`);

    } catch (error: any) {
      const duration = (Date.now() - stepStart) / 1000;
      results.push({
        step: step.name,
        success: false,
        duration,
        error: error.message
      });

      console.error(`\n❌ ${step.name} failed after ${duration.toFixed(0)}s`);
      console.error(`Error: ${error.message}\n`);

      // Ask if we should continue
      console.log('⚠️  Pipeline failed. Check the error above.\n');
      break;
    }
  }

  // Final report
  const totalDuration = (Date.now() - startTime) / 1000;

  console.log('\n' + '='.repeat(80));
  console.log('📊 PIPELINE COMPLETE!');
  console.log('='.repeat(80));

  results.forEach((result, i) => {
    const icon = result.success ? '✅' : '❌';
    console.log(`${icon} Step ${i + 1}: ${result.step} (${result.duration.toFixed(0)}s)`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  });

  console.log(`\n⏱️  Total time: ${Math.floor(totalDuration / 60)}m ${Math.floor(totalDuration % 60)}s`);
  console.log('='.repeat(80));

  // Save final report
  const report = {
    timestamp: new Date().toISOString(),
    totalDuration: totalDuration,
    steps: results,
    success: results.every(r => r.success)
  };

  fs.writeFileSync(
    'pipeline-report.json',
    JSON.stringify(report, null, 2)
  );
  console.log('\n💾 Pipeline report saved to: pipeline-report.json\n');

  if (report.success) {
    console.log('🎉 ALL STEPS COMPLETED SUCCESSFULLY!\n');
    console.log('Next steps:');
    console.log('1. Review the generated reports');
    console.log('2. Check database for updated data');
    console.log('3. Deploy frontend changes');
    console.log('4. Monitor for any issues\n');
  } else {
    console.log('⚠️  PIPELINE INCOMPLETE - Please review errors above\n');
  }
}

// Run pipeline
console.log('Starting in 3 seconds... (Ctrl+C to cancel)\n');
setTimeout(() => {
  runPipeline().catch(console.error);
}, 3000);
