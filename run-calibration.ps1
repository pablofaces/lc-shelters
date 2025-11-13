# Load environment variables from .env file
Get-Content .env | ForEach-Object {
    if ($_ -match '^([^#][^=]+)=(.*)$') {
        $name = $matches[1].Trim()
        $value = $matches[2].Trim('"')
        [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
}

Write-Host "🚀 STARTING CALIBRATION - 50 STREETS" -ForegroundColor Green
Write-Host ""
Write-Host "This will:" -ForegroundColor Cyan
Write-Host "  • Measure 50 representative streets" -ForegroundColor White
Write-Host "  • Take ~2-3 hours (automated)" -ForegroundColor White
Write-Host "  • Cost: ~$0.25 (API calls)" -ForegroundColor White
Write-Host "  • Build correlation model" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to cancel, or wait 5 seconds to continue..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "Starting calibration..." -ForegroundColor Green
Write-Host ""

# Run the calibration script
npx tsx scripts/calibration-50-streets.ts
