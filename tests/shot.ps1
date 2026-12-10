# Bildschirmfotos einzelner Szenen (siehe _shot.html) im Handyformat 390×844.
#   .\shot.ps1 race pit weekend      →  tests\shots\race.png, …
[CmdletBinding(PositionalBinding = $false)]
param([Parameter(Position = 0, ValueFromRemainingArguments = $true)][string[]]$Scenes)
$dir = $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$prof = Join-Path $env:TEMP 'pitwall-test-edge'
$outDir = Join-Path $dir 'shots'; New-Item -ItemType Directory -Force $outDir | Out-Null
if (-not $Scenes) { $Scenes = @('start') }
foreach ($s in $Scenes) {
  $png = Join-Path $outDir "$s.png"; Remove-Item $png -ErrorAction SilentlyContinue
  $url = 'file:///' + ((Join-Path $dir '_shot.html') -replace '\\', '/') + "#$s"
  Start-Process -FilePath $edge -ArgumentList @('--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1', "--user-data-dir=$prof", '--window-size=390,844', "--screenshot=$png", $url) -Wait -RedirectStandardOutput "$env:TEMP\pitwall-shot.out" -RedirectStandardError "$env:TEMP\pitwall-shot.err"
  if (Test-Path $png) { Write-Host "✓ $png" -ForegroundColor Green } else { Write-Host "✗ $s" -ForegroundColor Red }
}
