# Test Nightly Enrichment Function
# This will show if environment variables are set

Write-Host "Testing nightly enrichment function..." -ForegroundColor Cyan

# Get service role key from user
$serviceRoleKey = Read-Host "Enter your Supabase Service Role Key (from Settings > API)"

Write-Host "`nCalling function..." -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest `
        -Uri "https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment" `
        -Method POST `
        -Headers @{
            "Authorization" = "Bearer $serviceRoleKey"
            "Content-Type" = "application/json"
        } `
        -Body "{}"
    
    Write-Host "`n✅ SUCCESS!" -ForegroundColor Green
    Write-Host "Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "`nResponse:" -ForegroundColor Cyan
    $response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10
    
} catch {
    Write-Host "`n❌ FAILED!" -ForegroundColor Red
    Write-Host "Status: $($_.Exception.Response.StatusCode.Value__)" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response.StatusCode.Value__ -eq 401) {
        Write-Host "`n⚠️  401 Unauthorized - Environment variables are NOT set!" -ForegroundColor Yellow
        Write-Host "`nYou need to set these in Supabase Dashboard:" -ForegroundColor Yellow
        Write-Host "1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions" -ForegroundColor White
        Write-Host "2. Click 'nightly-enrichment'" -ForegroundColor White
        Write-Host "3. Click 'Settings' tab" -ForegroundColor White
        Write-Host "4. Add environment variables:" -ForegroundColor White
        Write-Host "   - GOOGLE_PLACES_API_KEY" -ForegroundColor Cyan
        Write-Host "   - SUPABASE_URL = https://dmejdxjbvzltxwrafdub.supabase.co" -ForegroundColor Cyan
        Write-Host "   - SUPABASE_SERVICE_ROLE_KEY" -ForegroundColor Cyan
    }
}

Write-Host "`nPress any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
