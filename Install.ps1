#Requires -Version 5.1
<#
.SYNOPSIS
  Installs the Skull Hotel overlay into the Steam (Electron) build.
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
	throw 'Chiudi Skull Hotel prima di installare.'
}

$utf8 = New-Object System.Text.UTF8Encoding($false)

function Invoke-Patch([string]$text, [string]$label, [string]$regex, [int]$expected, [scriptblock]$replace) {
	$found = [regex]::Matches($text, $regex)
	if ($found.Count -ne $expected) {
		throw "Patch '$label': attese $expected corrispondenze, trovate $($found.Count). La versione del gioco potrebbe essere cambiata."
	}
	# Replace from the end so earlier indices stay valid.
	for ($i = $found.Count - 1; $i -ge 0; $i--) {
		$m = $found[$i]
		$text = $text.Substring(0, $m.Index) + (& $replace $m) + $text.Substring($m.Index + $m.Length)
	}
	Write-Host "  patch '$label' applicata ($expected)"
	return $text
}

# --- main.js: always re-patch from the pristine copy so new hooks are applied on upgrade ---
$main = [IO.File]::ReadAllText($paths.MainJs, $utf8)
if ($main.Contains($MarkerJs)) {
	if (-not (Test-Path $paths.MainJsBak)) { throw 'main.js risulta patchato ma il backup manca: verifica i file del gioco da Steam e reinstalla.' }
	$main = [IO.File]::ReadAllText($paths.MainJsBak, $utf8)
	Write-Host 'main.js gia patchato: riapplico le patch dal backup.' -ForegroundColor Yellow
} else {
	Copy-Item $paths.MainJs $paths.MainJsBak -Force
}

$sh = $MarkerJs
# Matches "<id>=<create>(<middleware>((n,e)=>({<firstKey>" independent of minified names.
$stores = [ordered]@{
	game      = 'seedData:'
	hiding    = 'isMonsterKnocking:'
	monster   = 'monsterState:'
	settings  = 'roomCount:'
	interface = 'cursor:'
}
foreach ($name in $stores.Keys) {
	$pattern = '([\w$]+)=((?:[\w$]+\()+(?:\([\w$,]*\)|[\w$]+)=>\(\{)(?=' + [regex]::Escape($stores[$name]) + ')'
	$main = Invoke-Patch $main "store:$name" $pattern 1 {
		param($m) $m.Groups[1].Value + "=($sh=$sh||{}).$name=" + $m.Groups[2].Value
	}
}

# Movement velocity: "<dir>.multiplyScalar(<baseSpeed>*(1-<listening>*(1-<mult>)))".
$main = Invoke-Patch $main 'speed' '(\.multiplyScalar\()([\w$]+\*\(1-[\w$]+\*\(1-[\w$]+\)\))(\))' 1 {
	param($m) $m.Groups[1].Value + $m.Groups[2].Value + "*($sh&&$sh.speed||1)" + $m.Groups[3].Value
}

# Player collision checks (walk + jump): "return <cell>.type===<CELL>.WALL?!0:...".
$main = Invoke-Patch $main 'noclip' '(=[\w$]+\([\w$]+,[\w$]+\);return )([\w$]+)(\.type===[\w$]+\.WALL\?!0:)' 2 {
	param($m) $m.Groups[1].Value + "($sh&&$sh.noclip)?!1:" + $m.Groups[2].Value + $m.Groups[3].Value
}

# Flashlight component "{scene:<x>}=<useThree>()": exposes the R3F state (scene, gl, camera) for light mods.
$main = Invoke-Patch $main 'r3f' '(\{scene:[\w$]+\}=)([\w$]+\(\))' 1 {
	param($m) $m.Groups[1].Value + "(($sh=$sh||{}).r3f=" + $m.Groups[2].Value + ")"
}

[IO.File]::WriteAllText($paths.MainJs, $main, $utf8)
Write-Host 'main.js patchato.' -ForegroundColor Green

# --- overlay script ---
New-Item -ItemType Directory -Force -Path $paths.OverlayDir | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'overlay\skull-overlay.js') $paths.OverlayJs -Force
Write-Host 'Overlay copiato.' -ForegroundColor Green

# --- index.html: load overlay before the game bundle ---
$html = [IO.File]::ReadAllText($paths.IndexHtml, $utf8)
if ($html.Contains($ScriptTag)) {
	Write-Host 'index.html gia patchato.' -ForegroundColor Yellow
} else {
	$anchor = '<script type="module"'
	$at = $html.IndexOf($anchor)
	if ($at -lt 0) { throw 'Tag <script type="module"> non trovato in index.html.' }
	Copy-Item $paths.IndexHtml $paths.IndexHtmlBak -Force
	$html = $html.Insert($at, $ScriptTag + "`n`t`t")
	[IO.File]::WriteAllText($paths.IndexHtml, $html, $utf8)
	Write-Host 'index.html patchato.' -ForegroundColor Green
}

Write-Host ''
Write-Host 'Installazione completata. Avvia il gioco: F8 mostra/nasconde l''overlay, F9 stanze vuote, F7 menu MODS.' -ForegroundColor Cyan
