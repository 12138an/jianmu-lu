# Build the web game and push the source tree to GitHub using only the REST API (no git CLI required).
# GitHub Actions then publishes dist/ to GitHub Pages and builds the APK.
param(
  [string]$Owner = '12138an',
  [string]$Repo = 'jianmu-lu',
  [string]$Message = '',
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$tokenFile = Join-Path $root '.tools\github-token.txt'
if (-not (Test-Path -LiteralPath $tokenFile)) {
  throw 'Missing .tools\github-token.txt. Run github-login.cmd first.'
}
$token = (Get-Content -LiteralPath $tokenFile -Raw -Encoding ASCII).Trim()
$headers = @{
  Authorization = "Bearer $token"
  Accept = 'application/vnd.github+json'
  'X-GitHub-Api-Version' = '2022-11-28'
  'User-Agent' = 'jianmu-lu-publisher'
}

function Invoke-Api([string]$Method, [string]$Path, $Body = $null) {
  $uri = "https://api.github.com$Path"
  $params = @{ Method = $Method; Uri = $uri; Headers = $headers; TimeoutSec = 60 }
  if ($null -ne $Body) {
    $params.ContentType = 'application/json; charset=utf-8'
    $params.Body = ($Body | ConvertTo-Json -Depth 20 -Compress)
  }
  return Invoke-RestMethod @params
}

function Get-ApiErrorStatus($errorRecord) {
  try { return [int]$errorRecord.Exception.Response.StatusCode } catch { return 0 }
}

Write-Host '1/5 Verify GitHub account...'
$user = Invoke-Api 'GET' '/user'
if ($user.login.ToLowerInvariant() -ne $Owner.ToLowerInvariant()) {
  throw "Logged in as $($user.login), which does not match target owner $Owner. Repository left untouched."
}
Write-Host "    Logged in as $($user.login)"

Write-Host '2/5 Check repository and Pages...'
$repoPath = "/repos/$Owner/$Repo"
$repoExists = $true
try { $repoInfo = Invoke-Api 'GET' $repoPath } catch {
  if ((Get-ApiErrorStatus $_) -eq 404) { $repoExists = $false } else { throw }
}
if (-not $repoExists) {
  Write-Host "    Creating public repository $Owner/$Repo"
  $repoInfo = Invoke-Api 'POST' '/user/repos' @{
    name = $Repo
    description = 'Jianmu Lu - original Chinese xianxia chop-tree idle game (Phaser + TypeScript)'
    private = $false
    has_issues = $false
    has_projects = $false
    has_wiki = $false
    auto_init = $false
  }
} else {
  Write-Host "    Repository exists: $($repoInfo.html_url)"
}

# GitHub's Git Data API cannot create blobs in a completely empty repository.
# Seed main with one tiny file through the Contents API when needed.
try {
  $null = Invoke-Api 'GET' "$repoPath/git/ref/heads/main"
} catch {
  if ((Get-ApiErrorStatus $_) -in @(404, 409)) {
    Write-Host '    Seeding initial main branch...'
    $seed = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("init`n"))
    $null = Invoke-Api 'PUT' "$repoPath/contents/.gitkeep" @{ message = 'Initialize repository'; content = $seed; branch = 'main' }
    Start-Sleep -Seconds 2
  } else { throw }
}

if (-not $SkipBuild) {
  Write-Host '3/5 Build web app...'
  Push-Location $root
  try {
    $node = Join-Path $env:USERPROFILE '.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
    if (-not (Test-Path -LiteralPath $node)) { $node = (Get-Command node -ErrorAction Stop).Source }
    & $node '.\node_modules\vite\bin\vite.js' build
    if ($LASTEXITCODE -ne 0) { throw 'vite build failed; nothing pushed.' }
  } finally { Pop-Location }
} else {
  Write-Host '3/5 Skip build (-SkipBuild)'
}

Write-Host '4/5 Upload source files (GitHub Git Data API)...'
$skipNames = @('node_modules', 'dist', '.tools', 'art_src', '.git', 'release', '.tmp', '.vite')
$files = Get-ChildItem -LiteralPath $root -Recurse -File -Force | Where-Object {
  $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
  $parts = $rel.Split('/')
  -not ($parts | Where-Object { $skipNames -contains $_ }) -and
  $rel -notmatch '^android/(\.gradle|build|app/build)/' -and
  $rel -notmatch '\.(log|tmp)$'
}
Write-Host "    Uploading $($files.Count) files, $([math]::Round(($files | Measure-Object Length -Sum).Sum / 1MB, 1)) MB"

$tree = @()
$index = 0
foreach ($file in $files) {
  $index += 1
  $rel = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
  $bytes = [IO.File]::ReadAllBytes($file.FullName)
  $b64 = [Convert]::ToBase64String($bytes)
  $blob = Invoke-Api 'POST' "/repos/$Owner/$Repo/git/blobs" @{ content = $b64; encoding = 'base64' }
  $tree += @{ path = $rel; mode = '100644'; type = 'blob'; sha = $blob.sha }
  if ($index % 15 -eq 0) { Write-Host "    ...$index / $($files.Count)" }
}
$newTree = Invoke-Api 'POST' "/repos/$Owner/$Repo/git/trees" @{ tree = $tree }
if (-not $Message) { $Message = "Update Jianmu Lu v0.3.0 - $(Get-Date -Format 'yyyy-MM-dd HH:mm')" }

$parents = @()
$branchExists = $true
try {
  $ref = Invoke-Api 'GET' "/repos/$Owner/$Repo/git/ref/heads/main"
  $parents = @($ref.object.sha)
} catch {
  if ((Get-ApiErrorStatus $_) -in @(404, 409, 422)) {
    $branchExists = $false
  } else { throw }
}
$commitBody = @{ message = $Message; tree = $newTree.sha; parents = $parents }
$commit = Invoke-Api 'POST' "/repos/$Owner/$Repo/git/commits" $commitBody
if ($branchExists) {
  $null = Invoke-Api 'PATCH' "/repos/$Owner/$Repo/git/refs/heads/main" @{ sha = $commit.sha; force = $true }
} else {
  $null = Invoke-Api 'POST' "/repos/$Owner/$Repo/git/refs" @{ ref = 'refs/heads/main'; sha = $commit.sha }
}
Write-Host "    Committed $($commit.sha.Substring(0, 10))"

Write-Host '5/5 Enable GitHub Pages (Source: GitHub Actions)...'
$pagesUrl = "https://$Owner.github.io/$Repo/"
try {
  $pages = Invoke-Api 'GET' "$repoPath/pages"
  if ($pages.build_type -ne 'workflow') {
    $null = Invoke-Api 'PUT' "$repoPath/pages" @{ build_type = 'workflow' }
  }
  Write-Host "    Pages is enabled: $pagesUrl"
} catch {
  $status = Get-ApiErrorStatus $_
  if ($status -eq 404) {
    try {
      $null = Invoke-Api 'POST' "$repoPath/pages" @{ build_type = 'workflow' }
      Write-Host "    Pages is enabled: $pagesUrl"
    } catch {
      Write-Host "    Could not enable Pages automatically: $($_.Exception.Message)"
      Write-Host '    In the repository: Settings -> Pages -> Source: GitHub Actions.'
    }
  } else {
    Write-Host "    Could not read Pages state: $($_.Exception.Message)"
  }
}
Write-Host ''
Write-Host "Done. Actions will build and publish. Open $pagesUrl after a minute or two."
Write-Host "Runs: https://github.com/$Owner/$Repo/actions"
Write-Host "APK: Actions -> Build Android APK -> latest run -> Artifacts -> jianmu-lu-android-debug"
