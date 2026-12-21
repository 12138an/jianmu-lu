# Allow a phone on the same Wi-Fi to reach the local Vite dev server (TCP 5173).
# Run through allow-phone.cmd; Windows will ask for administrator permission once.
$ErrorActionPreference = 'Stop'
$ruleName = 'Jianmu Lu LAN 5173'

try {
  Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule -ErrorAction SilentlyContinue
  New-NetFirewallRule `
    -DisplayName $ruleName `
    -Description 'Allow a phone on the same local subnet to open the Jianmu Lu dev server on TCP 5173.' `
    -Direction Inbound `
    -Action Allow `
    -Protocol TCP `
    -LocalPort 5173 `
    -RemoteAddress LocalSubnet `
    -Profile Any | Out-Null
  Write-Host ''
  Write-Host 'Done. TCP 5173 is now allowed from the same local subnet only.'
  Write-Host 'Keep the play.cmd window open and open the LAN URL shown in it on your phone.'
  Write-Host 'To remove later: run allow-phone.cmd as admin, or remove the rule "Jianmu Lu LAN 5173" in Windows Firewall.'
  exit 0
} catch {
  Write-Host ''
  Write-Host "Could not add the firewall rule: $($_.Exception.Message)"
  Write-Host 'You can add it manually in Windows Defender Firewall: Inbound Rule -> TCP 5173 -> Allow, profiles Private/Public, Remote IP Local subnet.'
  exit 1
}
