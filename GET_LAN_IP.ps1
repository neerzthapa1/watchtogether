# Get your PC's LAN IP address
# This is what you'll use to access the app from mobile on the same Wi-Fi

Write-Host "Finding your PC's LAN IP address..." -ForegroundColor Cyan
Write-Host ""

# Get all network interfaces with IPv4 addresses
$networkInterfaces = Get-NetIPConfiguration | Where-Object {
    $_.IPv4DefaultGateway -ne $null -and
    $_.NetAdapter.Status -eq "Up"
}

if ($networkInterfaces.Count -eq 0) {
    Write-Host "❌ No active network interfaces found." -ForegroundColor Red
    exit 1
}

Write-Host "Active Network Interfaces:" -ForegroundColor Green
Write-Host ""

foreach ($interface in $networkInterfaces) {
    $ip = $interface.IPv4Address.IPAddress
    $adapter = $interface.NetAdapter.Name
    Write-Host "  Adapter: $adapter" -ForegroundColor Yellow
    Write-Host "  IP Address: $ip" -ForegroundColor White
    Write-Host "  → Use this URL on your phone:" -ForegroundColor Cyan
    Write-Host "    http://$ip`:3001" -ForegroundColor Green
    Write-Host ""
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "To access from mobile on the same Wi-Fi:" -ForegroundColor Yellow
Write-Host "   1. Ensure mobile is on the same Wi-Fi network" -ForegroundColor White
Write-Host "   2. Copy the IP address from above" -ForegroundColor White
Write-Host "   3. Open mobile browser and go to: http://[IP]:3001" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Cyan
