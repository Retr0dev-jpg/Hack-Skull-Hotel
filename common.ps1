$SteamAppId = '3739730'
$MarkerJs = 'window.__SH'
$ScriptTag = '<script src="skullhack/skull-overlay.js"></script>'

function Test-SkullHotelRoot([string]$dir) {
	return $dir -and (Test-Path (Join-Path $dir 'Skull Hotel.exe')) -and
		(Test-Path (Join-Path $dir 'resources\app\build\assets\main.js'))
}

function Get-SteamLibraries {
	$steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).SteamPath
	if (-not $steam) { return @() }
	$libs = @($steam -replace '/', '\')
	$vdf = Join-Path $steam 'steamapps\libraryfolders.vdf'
	if (Test-Path $vdf) {
		foreach ($line in Get-Content $vdf) {
			if ($line -match '^\s*"path"\s*"(.+)"') { $libs += ($Matches[1] -replace '\\\\', '\') }
		}
	}
	return $libs | Select-Object -Unique
}

function Resolve-SkullHotelPath([string]$GamePath) {
	if ($GamePath) {
		if (Test-SkullHotelRoot $GamePath) { return (Resolve-Path $GamePath).Path }
		throw "Percorso non valido (manca 'Skull Hotel.exe' o resources\app\build): $GamePath"
	}
	foreach ($lib in Get-SteamLibraries) {
		$acf = Join-Path $lib "steamapps\appmanifest_$SteamAppId.acf"
		if (Test-Path $acf) {
			$dirLine = Select-String -Path $acf -Pattern '"installdir"\s*"(.+)"' | Select-Object -First 1
			if ($dirLine) {
				$candidate = Join-Path $lib ('steamapps\common\' + $dirLine.Matches[0].Groups[1].Value)
				if (Test-SkullHotelRoot $candidate) { return $candidate }
			}
		}
	}
	$local = Join-Path (Split-Path $PSScriptRoot -Parent) 'Skull Hotel Steam Edition'
	if (Test-SkullHotelRoot $local) { return (Resolve-Path $local).Path }
	throw 'Skull Hotel non trovato. Passa il percorso con -GamePath "<cartella con Skull Hotel.exe>".'
}

function Get-SkullHotelPaths([string]$GameRoot) {
	$build = Join-Path $GameRoot 'resources\app\build'
	return [pscustomobject]@{
		Build        = $build
		MainJs       = Join-Path $build 'assets\main.js'
		MainJsBak    = Join-Path $build 'assets\main.js.skullhack.bak'
		IndexHtml    = Join-Path $build 'index.html'
		IndexHtmlBak = Join-Path $build 'index.html.skullhack.bak'
		OverlayDir   = Join-Path $build 'skullhack'
		OverlayJs    = Join-Path $build 'skullhack\skull-overlay.js'
	}
}
