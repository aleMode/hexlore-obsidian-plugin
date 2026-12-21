# Start the installed Obsidian on a THROWAWAY COPY of the dev vault, for QA and screenshots, with
# remote debugging (port 9223 by default, so it can run beside another dev Obsidian on 9222) and an
# isolated profile in .dev/obsidian-profile: personal vaults and settings are never touched, and the
# real campaign in ../obsidian-test-vault is never opened (docs/workflow.md §2, rule 4).
#
#   scripts/launchObsidian.ps1          copy the vault again (fresh), build into it, start
#   scripts/launchObsidian.ps1 -Keep    keep the copy as it is (after a previous run), build, start
#
# The source vault is $env:HEXLORE_VAULT, else ../obsidian-test-vault. The copy is .dev/qa-vault.
param([switch]$Keep)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dev = Join-Path $root '.dev'
$profileDir = Join-Path $dev 'obsidian-profile'
$copy = Join-Path $dev 'qa-vault'
$port = if ($env:CDP_PORT) { $env:CDP_PORT } else { '9223' }
$source = if ($env:HEXLORE_VAULT -and $env:HEXLORE_VAULT -ne 'none') { $env:HEXLORE_VAULT } else { Join-Path (Split-Path -Parent $root) 'obsidian-test-vault' }
$exe = Join-Path $env:LOCALAPPDATA 'Programs\Obsidian\Obsidian.exe'
if (-not (Test-Path $exe)) { throw "Obsidian not found at $exe" }

if (-not $Keep -or -not (Test-Path $copy)) {
	if (-not (Test-Path $source)) { throw "No dev vault at $source (set HEXLORE_VAULT)" }
	if (Test-Path $copy) { Remove-Item -Recurse -Force $copy }
	New-Item -ItemType Directory -Force $copy | Out-Null
	# Everything but the vault's git data and its per-device workspace.
	Get-ChildItem -Force $source | Where-Object { $_.Name -ne '.git' } | ForEach-Object { Copy-Item -Recurse -Force $_.FullName $copy }
	$ws = Join-Path $copy '.obsidian\workspace.json'
	if (Test-Path $ws) { Remove-Item -Force $ws }
}

# Build the plugin into the copy (production build, what a release ships).
Push-Location $root
try {
	$env:HEXLORE_VAULT = $copy
	npm run build | Out-Host
	if ($LASTEXITCODE -ne 0) { throw 'npm run build failed' }
} finally { Pop-Location }

New-Item -ItemType Directory -Force $profileDir | Out-Null
$vaultPath = $copy -replace '\\', '/'
Set-Content -Path (Join-Path $profileDir 'obsidian.json') -Encoding ascii -Value ('{"vaults":{"hexloreqavault":{"path":"' + $vaultPath + '","ts":1,"open":true}}}')

# The background flags keep rendering running when the window is covered, so automated runs don't stall.
Start-Process $exe -ArgumentList @(
	"--user-data-dir=`"$profileDir`"", "--remote-debugging-port=$port",
	'--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling')
Write-Host "Obsidian starting on a copy of $source; debugging on http://127.0.0.1:$port"
