# Poll the local Vite server, then open the game in a fresh browser window.
# Launched hidden by play.cmd. ASCII-only so Windows PowerShell 5.1 is happy.
$url = 'http://127.0.0.1:5173/'
$deadline = (Get-Date).AddSeconds(35)
$ready = $false
while ((Get-Date) -lt $deadline) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2 -ErrorAction Stop
        if ($response.StatusCode -eq 200) { $ready = $true; break }
    } catch {
        # Server is still starting; try again.
    }
    Start-Sleep -Milliseconds 500
}
if (-not $ready) { exit 1 }

$browserCandidates = @(
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe')
)
$browser = $browserCandidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1

try {
    if ($browser) {
        # A fresh window is visible even if an older Edge/Chrome window was left minimized.
        Start-Process -FilePath $browser -ArgumentList @('--new-window', '--start-maximized', $url)
    } else {
        Start-Process $url
    }
} catch {
    exit 1
}
exit 0
