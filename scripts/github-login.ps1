# Save a GitHub token locally for the publish scripts. The token is never written into the game files.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$tools = Join-Path $root '.tools'
New-Item -ItemType Directory -Force -Path $tools | Out-Null
$tokenFile = Join-Path $tools 'github-token.txt'

Write-Host ''
Write-Host 'Jianmu Lu - GitHub publish login'
Write-Host '---------------------------------'
Write-Host 'This one-time login lets the publish script create the public repo and deploy:'
Write-Host '  1. A browser will open GitHub token settings.'
Write-Host '  2. Create a classic Personal Access Token (classic) with scopes: repo, workflow.'
Write-Host '  3. Copy the token, come back here, and paste it at the hidden prompt.'
Write-Host '  4. The token is stored only in .tools\github-token.txt on this PC (git-ignored).'
Write-Host ''
Write-Host 'If the browser cannot open, visit https://github.com/settings/tokens/new?scopes=repo,workflow&description=Jianmu-Lu'
try {
  Start-Process 'https://github.com/settings/tokens/new?scopes=repo,workflow&description=Jianmu-Lu'
} catch {
  Write-Host 'Could not open the browser automatically.'
}

$secure = Read-Host 'Paste the GitHub token here (input is hidden)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
$token = ($token -replace '\s', '')
if ([string]::IsNullOrWhiteSpace($token)) {
  Write-Host 'No token entered. Nothing was saved.'
  exit 1
}

try {
  $headers = @{ Authorization = "Bearer $token"; 'User-Agent' = 'jianmu-lu-publisher'; Accept = 'application/vnd.github+json' }
  $user = Invoke-RestMethod -Uri 'https://api.github.com/user' -Headers $headers -TimeoutSec 20
  Set-Content -LiteralPath $tokenFile -Value $token -Encoding ASCII -NoNewline
  Write-Host ''
  Write-Host "Login OK: $($user.login) ($($user.name))"
  Write-Host 'Token saved locally. You can now close this window and tell the agent login is done.'
  exit 0
} catch {
  Write-Host ''
  Write-Host "Token check failed: $($_.Exception.Message)"
  Write-Host 'Make sure it is a classic token with repo and workflow scopes, and that this PC can reach api.github.com.'
  exit 1
}
