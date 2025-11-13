# Run Event Scrapers
# This script is called by Windows Task Scheduler

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

# Change to project directory
Set-Location $projectRoot

# Log file
$logFile = Join-Path $projectRoot "logs\scraper-$(Get-Date -Format 'yyyy-MM-dd').log"
$logDir = Split-Path -Parent $logFile
if (!(Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

function Write-Log {
    param($Message)
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] $Message"
    Write-Host $logMessage
    Add-Content -Path $logFile -Value $logMessage
}

Write-Log "=========================================="
Write-Log "Starting automated event scraping"
Write-Log "=========================================="

try {
    # Load environment variables
    if (Test-Path ".env") {
        Get-Content ".env" | ForEach-Object {
            if ($_ -match "^([^=]+)=(.*)$") {
                $name = $matches[1].Trim()
                $value = $matches[2].Trim('"')
                [Environment]::SetEnvironmentVariable($name, $value, "Process")
            }
        }
        Write-Log "Environment variables loaded"
    }
    
    # Run scrapers
    Write-Log "Running all scrapers..."
    $env:VITE_SUPABASE_URL = [Environment]::GetEnvironmentVariable("VITE_SUPABASE_URL", "Process")
    $env:VITE_SUPABASE_ANON_KEY = [Environment]::GetEnvironmentVariable("VITE_SUPABASE_ANON_KEY", "Process")
    $env:GOOGLE_MAPS_API_KEY = [Environment]::GetEnvironmentVariable("GOOGLE_MAPS_API_KEY", "Process")
    
    $output = npx tsx scripts/test-all-scrapers.ts 2>&1
    Write-Log $output
    
    if ($LASTEXITCODE -ne 0) {
        throw "Scraper failed with exit code $LASTEXITCODE"
    }
    
    Write-Log "Scrapers completed successfully"
    
    # Calculate impacts
    Write-Log "Calculating bus stop impacts..."
    $output = npx tsx scripts/calculate-event-impacts.ts 2>&1
    Write-Log $output
    
    if ($LASTEXITCODE -ne 0) {
        throw "Impact calculation failed with exit code $LASTEXITCODE"
    }
    
    Write-Log "Impact calculation completed successfully"
    
    Write-Log "=========================================="
    Write-Log "Automated scraping completed successfully"
    Write-Log "=========================================="
    
} catch {
    Write-Log "ERROR: $_"
    Write-Log "=========================================="
    Write-Log "Automated scraping failed"
    Write-Log "=========================================="
    exit 1
}
