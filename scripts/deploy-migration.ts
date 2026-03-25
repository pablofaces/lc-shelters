/**
 * Deploy Database Migration
 * Adds unique constraint to prevent duplicate events
 */

import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function deployMigration() {
  console.log('🔧 DEPLOYING DATABASE MIGRATION\n');
  console.log('='.repeat(60));
  console.log('Adding unique constraint on (source, source_id)');
  console.log('This prevents duplicate events at database level');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    // Read migration file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20251114_add_events_unique_constraint.sql');
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    
    console.log('📄 Migration SQL:\n');
    console.log(sql);
    console.log('\n' + '='.repeat(60) + '\n');
    
    // Execute migration
    console.log('⚙️  Executing migration...\n');
    
    // Split into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    for (const statement of statements) {
      if (statement.toLowerCase().includes('comment on')) {
        // Skip comments as they might not be supported via RPC
        continue;
      }
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement + ';' });
        
        if (error) {
          // Try direct execution if RPC fails
          console.log('   ⚠️  RPC failed, trying direct execution...');
          // Note: Direct SQL execution requires service role key
          console.log('   ℹ️  Please run this migration manually in Supabase SQL Editor');
          console.log('   📁 File: supabase/migrations/20251114_add_events_unique_constraint.sql\n');
          return false;
        }
      } catch (err: any) {
        console.log('   ⚠️  Could not execute via API');
        console.log('   ℹ️  Please run this migration manually in Supabase SQL Editor');
        console.log('   📁 File: supabase/migrations/20251114_add_events_unique_constraint.sql\n');
        return false;
      }
    }
    
    console.log('✅ Migration deployed successfully!\n');
    return true;
    
  } catch (error: any) {
    console.error('❌ Migration failed:', error.message);
    console.log('\n📋 MANUAL DEPLOYMENT REQUIRED:');
    console.log('1. Open Supabase Dashboard → SQL Editor');
    console.log('2. Copy contents of: supabase/migrations/20251114_add_events_unique_constraint.sql');
    console.log('3. Paste and run in SQL Editor\n');
    return false;
  }
}

deployMigration().then(success => {
  if (!success) {
    console.log('⚠️  Migration needs manual deployment');
    console.log('   But we can still test the scrapers!\n');
  }
});
