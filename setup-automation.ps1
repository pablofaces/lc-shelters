# Setup Automated Event Scraping
# This script sets up weekly automated scraping

Write-Host ""
Write-Host "[AUTOMATION SETUP]" -ForegroundColor Cyan
Write-Host "=" * 60
Write-Host ""

# Check if pg_cron is available
Write-Host "[INFO] Setting up automated event scraping..." -ForegroundColor Yellow
Write-Host ""

# Option 1: Using Supabase pg_cron
Write-Host "[OPTION 1] Supabase pg_cron (Recommended)" -ForegroundColor Green
Write-Host "Run this SQL in Supabase SQL Editor:"
Write-Host ""
Write-Host "-- Enable extensions" -ForegroundColor Gray
Write-Host "CREATE EXTENSION IF NOT EXISTS pg_cron;" -ForegroundColor White
Write-Host "CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;" -ForegroundColor White
Write-Host ""
Write-Host "-- Schedule weekly scraping (every Monday at 2 AM)" -ForegroundColor Gray
Write-Host "SELECT cron.schedule(" -ForegroundColor White
Write-Host "  'scrape-events-weekly'," -ForegroundColor White
Write-Host "  '0 2 * * 1'," -ForegroundColor White
Write-Host "  \$\$" -ForegroundColor White
Write-Host "  SELECT extensions.http_post(" -ForegroundColor White
Write-Host "    url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/scrape-events'," -ForegroundColor White
Write-Host "    headers:='{\"Authorization\": \"Bearer YOUR_KEY\"}'::jsonb" -ForegroundColor White
Write-Host "  );" -ForegroundColor White
Write-Host "  \$\$" -ForegroundColor White
Write-Host ");" -ForegroundColor White
Write-Host ""

# Option 2: Using Windows Task Scheduler
Write-Host "[OPTION 2] Windows Task Scheduler (Alternative)" -ForegroundColor Green
Write-Host ""
Write-Host "Creating Windows scheduled task..." -ForegroundColor Yellow

$taskName = "ScrapeEventsWeekly"
$scriptPath = Join-Path $PSScriptRoot "scripts\run-scrapers.ps1"
$taskExists = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if ($taskExists) {
    Write-Host "[WARNING] Task '$taskName' already exists. Skipping..." -ForegroundColor Yellow
} else {
    # Create the action
    $action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`""
    
    # Create the trigger (every Monday at 2 AM)
    $trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 2am
    
    # Create the task
    $principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType S4U
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
    
    try {
        Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description "Scrape events from ShowsHappening and VisitMalta weekly" | Out-Null
        Write-Host "[OK] Scheduled task created successfully!" -ForegroundColor Green
        Write-Host "    Task: $taskName" -ForegroundColor Gray
        Write-Host "    Schedule: Every Monday at 2:00 AM" -ForegroundColor Gray
    } catch {
        Write-Host "[ERROR] Failed to create scheduled task: $_" -ForegroundColor Red
    }
}

Write-Host ""

# Option 3: Using GitHub Actions
Write-Host "[OPTION 3] GitHub Actions (If using GitHub)" -ForegroundColor Green
Write-Host ""
Write-Host "Create .github/workflows/scrape-events.yml:" -ForegroundColor Yellow
Write-Host ""
Write-Host "name: Scrape Events Weekly" -ForegroundColor Gray
Write-Host ""
Write-Host "on:" -ForegroundColor Gray
Write-Host "  schedule:" -ForegroundColor Gray
Write-Host "    - cron: '0 2 * * 1'  # Every Monday at 2 AM" -ForegroundColor Gray
Write-Host "  workflow_dispatch:  # Manual trigger" -ForegroundColor Gray
Write-Host ""
Write-Host "jobs:" -ForegroundColor Gray
Write-Host "  scrape:" -ForegroundColor Gray
Write-Host "    runs-on: ubuntu-latest" -ForegroundColor Gray
Write-Host "    steps:" -ForegroundColor Gray
Write-Host "      - uses: actions/checkout@v3" -ForegroundColor Gray
Write-Host "      - uses: actions/setup-node@v3" -ForegroundColor Gray
Write-Host "      - run: npm install" -ForegroundColor Gray
Write-Host "      - run: npx tsx scripts/test-all-scrapers.ts" -ForegroundColor Gray
Write-Host "        env:" -ForegroundColor Gray
Write-Host "          VITE_SUPABASE_URL: \${{ secrets.VITE_SUPABASE_URL }}" -ForegroundColor Gray
Write-Host "          VITE_SUPABASE_ANON_KEY: \${{ secrets.VITE_SUPABASE_ANON_KEY }}" -ForegroundColor Gray
Write-Host "          GOOGLE_MAPS_API_KEY: \${{ secrets.GOOGLE_MAPS_API_KEY }}" -ForegroundColor Gray
Write-Host "      - run: npx tsx scripts/calculate-event-impacts.ts" -ForegroundColor Gray
Write-Host ""

Write-Host "=" * 60
Write-Host "[SUCCESS] Automation setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Choose your preferred automation method (Option 1, 2, or 3)" -ForegroundColor White
Write-Host "2. Test the automation manually first" -ForegroundColor White
Write-Host "3. Monitor the first few automated runs" -ForegroundColor White
Write-Host ""
Write-Host "To test manually:" -ForegroundColor Cyan
Write-Host "  npx tsx scripts/test-all-scrapers.ts" -ForegroundColor White
Write-Host "  npx tsx scripts/calculate-event-impacts.ts" -ForegroundColor White
Write-Host ""
