# Pitwall-Tests im unsichtbaren Edge-Browser ausführen.
#   .\run.ps1                 alle Tests
#   .\run.ps1 rennen ligen    nur bestimmte Tests (Dateiname ohne .html)
#   .\run.ps1 -Detail         zusätzlich die komplette Ausgabe jedes Tests zeigen
# Ein Test gilt als bestanden, wenn kein "FAIL", keine Ausnahme (EXC) und keine JS-Fehler (ERRS) auftreten.
[CmdletBinding(PositionalBinding = $false)]
param([switch]$Detail, [int]$Timeout = 300, [Parameter(Position = 0, ValueFromRemainingArguments = $true)][string[]]$Names)
$ErrorActionPreference = 'Stop'
$dir = $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge nicht gefunden' }
$prof = Join-Path $env:TEMP 'pitwall-test-edge'
$files = if ($Names) { $Names | ForEach-Object { Join-Path $dir (($_ -replace '\.html$', '') + '.html') } } else { Get-ChildItem $dir -Filter *.html | Where-Object { $_.Name -notlike '_*' } | ForEach-Object FullName }
$failed = 0; $t0 = Get-Date
foreach ($f in $files) {
  $name = [IO.Path]::GetFileNameWithoutExtension($f)
  if (-not (Test-Path $f)) { Write-Host ("✗ {0,-24} Datei fehlt" -f $name) -ForegroundColor Red; $failed++; continue }
  $dom = Join-Path $env:TEMP "pitwall-$name.dom.txt"
  $url = 'file:///' + ($f -replace '\\', '/')
  $p = Start-Process -FilePath $edge -ArgumentList @('--headless', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=$prof", '--dump-dom', $url) -RedirectStandardOutput $dom -RedirectStandardError "$dom.err" -PassThru
  $sw = [Diagnostics.Stopwatch]::StartNew()
  if (-not $p.WaitForExit($Timeout * 1000)) { try { $p.Kill() } catch {} ; Write-Host ("✗ {0,-24} Zeitüberschreitung ({1} s)" -f $name, $Timeout) -ForegroundColor Red; $failed++; continue }
  $c = Get-Content $dom -Raw -Encoding UTF8
  $i = $c.IndexOf('<pre id="out">'); $j = if ($i -ge 0) { $c.IndexOf('</pre>', $i) } else { -1 }
  $out = if ($i -ge 0 -and $j -gt $i) { [Net.WebUtility]::HtmlDecode($c.Substring($i + 14, $j - $i - 14)) } else { '' }
  $lines = $out -split "`n"
  $bad = $lines | Where-Object { $_ -match '^(FAIL|EXC)|NOT DONE' -or ($_ -match '^ERRS ' -and $_ -notmatch '^ERRS \[\]') }
  $okN = ($lines | Where-Object { $_ -match '^OK' }).Count
  $secs = [math]::Round($sw.Elapsed.TotalSeconds)
  if (-not $out) { Write-Host ("✗ {0,-24} keine Ausgabe" -f $name) -ForegroundColor Red; $failed++ }
  elseif ($bad) { Write-Host ("✗ {0,-24} {1} OK, {2} Problem(e) · {3} s" -f $name, $okN, $bad.Count, $secs) -ForegroundColor Red; $bad | ForEach-Object { Write-Host "    $_" -ForegroundColor Red }; $failed++ }
  else { Write-Host ("✓ {0,-24} {1} OK · {2} s" -f $name, $okN, $secs) -ForegroundColor Green }
  if ($Detail) { $lines | ForEach-Object { Write-Host "    $_" } }
}
$total = @($files).Count
Write-Host ''
Write-Host ("{0} von {1} Tests bestanden · {2} s" -f ($total - $failed), $total, [math]::Round(((Get-Date) - $t0).TotalSeconds)) -ForegroundColor $(if ($failed) { 'Red' } else { 'Green' })
exit $failed
