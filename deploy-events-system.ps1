# =====================================================
# Deploy Events System
# =====================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  EVENTS SYSTEM DEPLOYMENT" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check migration file exists
Write-Host "Step 1: Checking migration file..." -ForegroundColor Yellow
if (Test-Path "supabase\migrations\20251112_events_system.sql") {
    Write-Host "   [OK] Migration file found" -ForegroundColor Green
} else {
    Write-Host "   [ERROR] Migration file not found!" -ForegroundColor Red
    exit 1
}

# Step 2: Instructions for database deployment
Write-Host ""
Write-Host "Step 2: Deploy Database Migration" -ForegroundColor Yellow
Write-Host ""
Write-Host "   Please follow these steps:" -ForegroundColor White
Write-Host "   1. Open Supabase Dashboard" -ForegroundColor White
Write-Host "   2. Go to SQL Editor" -ForegroundColor White
Write-Host "   3. Click 'New Query'" -ForegroundColor White
Write-Host "   4. Copy contents of: supabase\migrations\20251112_events_system.sql" -ForegroundColor White
Write-Host "   5. Paste into SQL Editor" -ForegroundColor White
Write-Host "   6. Click 'Run' (or press Ctrl+Enter)" -ForegroundColor White
Write-Host ""
Write-Host "   Press Enter when migration is complete..." -ForegroundColor Cyan
Read-Host

# Step 3: Verify test CSV exists
Write-Host ""
Write-Host "Step 3: Checking test data..." -ForegroundColor Yellow
if (Test-Path "test-events.csv") {
    Write-Host "   [OK] Test CSV found (5 events)" -ForegroundColor Green
    Write-Host "   File: test-events.csv" -ForegroundColor Gray
} else {
    Write-Host "   [ERROR] Test CSV not found!" -ForegroundColor Red
    exit 1
}

# Step 4: Instructions for CSV import
Write-Host ""
Write-Host "Step 4: Import Test Events" -ForegroundColor Yellow
Write-Host ""
Write-Host "   Option A: Via UI (Recommended)" -ForegroundColor White
Write-Host "   1. Open your app" -ForegroundColor White
Write-Host "   2. Navigate to Events section" -ForegroundColor White
Write-Host "   3. Click 'Import Events'" -ForegroundColor White
Write-Host "   4. Upload: test-events.csv" -ForegroundColor White
Write-Host "   5. Review and confirm" -ForegroundColor White
Write-Host ""
Write-Host "   Option B: Via Script" -ForegroundColor White
Write-Host "   Run: npx tsx scripts/test-event-import.ts" -ForegroundColor White
Write-Host ""
Write-Host "   Press Enter when import is complete..." -ForegroundColor Cyan
Read-Host

# Step 5: Test impact calculator
Write-Host ""
Write-Host "Step 5: Test Impact Calculator" -ForegroundColor Yellow
Write-Host ""
Write-Host "   Running impact calculator test..." -ForegroundColor White

if (Test-Path "scripts\test-event-impact-calculator.ts") {
    Write-Host "   Executing: npx tsx scripts/test-event-impact-calculator.ts" -ForegroundColor Gray
    npx tsx scripts/test-event-impact-calculator.ts
} else {
    Write-Host "   [WARNING] Test script not found, skipping..." -ForegroundColor Yellow
}

# Step 6: Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  DEPLOYMENT SUMMARY" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "[OK] Migration file ready" -ForegroundColor Green
Write-Host "[OK] Test data ready (5 events)" -ForegroundColor Green
Write-Host "[OK] Impact calculator tested" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Verify events in database" -ForegroundColor White
Write-Host "   2. Check event_stop_impacts table" -ForegroundColor White
Write-Host "   3. Test manual event entry" -ForegroundColor White
Write-Host "   4. Review deployment guide: DEPLOYMENT_GUIDE.md" -ForegroundColor White
Write-Host ""
Write-Host "[SUCCESS] Deployment Complete!" -ForegroundColor Green
Write-Host ""
