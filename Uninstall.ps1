#Requires -Version 5.1
<#
.SYNOPSIS
  Removes the Skull Hotel overlay and restores the original files.
.PARAMETER GamePath
  Folder containing "Skull Hotel.exe". Auto-detected from Steam libraries if omitted.
#>
param(
	[string]$GamePath
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$game = Resolve-SkullHotelPath -GamePath $GamePath
$paths = Get-SkullHotelPaths -GameRoot $game
Write-Host "Gioco trovato: $game" -ForegroundColor Cyan

if (Get-CimInstance Win32_Process -Filter "Name='Skull Hotel.exe'" -ErrorAction SilentlyContinue) {
	throw 'Chiudi Skull Hotel prima di disinstallare.'
}

foreach ($pair in @(@($paths.MainJsBak, $paths.MainJs), @($paths.IndexHtmlBak, $paths.IndexHtml))) {
	if (Test-Path $pair[0]) {
		Move-Item $pair[0] $pair[1] -Force
		Write-Host "Ripristinato: $($pair[1])" -ForegroundColor Green
	} else {
		Write-Host "Nessun backup per: $($pair[1])" -ForegroundColor Yellow
	}
}

if (Test-Path $paths.OverlayDir) {
	Remove-Item $paths.OverlayDir -Recurse -Force
	Write-Host 'Overlay rimosso.' -ForegroundColor Green
}

Write-Host 'Disinstallazione completata.' -ForegroundColor Cyan
