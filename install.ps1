param([switch]$Restore, [int[]]$Monitors, [string]$Engine = 'C:\Program Files\Wallpaper Engine')
$ErrorActionPreference='Stop'
if (!$Monitors) {
    Add-Type -AssemblyName System.Windows.Forms
    $Monitors = 0..([System.Windows.Forms.Screen]::AllScreens.Count - 1)
}
$program = Join-Path $Engine 'wallpaper64.exe'
if (!(Test-Path -LiteralPath $program)){throw "Wallpaper Engine not found in $Engine"}
$projects = Join-Path $Engine 'projects\myprojects'
$dest = Join-Path $projects 'QuietBay'
if ($Restore) {
    $dest = Join-Path $projects 'WoDDT'
} else {
    if (Test-Path -LiteralPath $dest) {
        if (!(Test-Path -LiteralPath (Join-Path $dest '.quiet-bay'))){throw "Unrelated folder: $dest"}
    } else {
        New-Item -ItemType Directory -Path $dest | Out-Null
        New-Item -ItemType File -Path (Join-Path $dest '.quiet-bay') | Out-Null
    }
    & (Join-Path $PSScriptRoot 'sync-scenarios.ps1')
    $scenarioDir=Join-Path $dest 'scenarios'
    New-Item -ItemType Directory -Path $scenarioDir -Force | Out-Null
    $localSettings=Join-Path $dest 'settings.local.js'
    if (!(Test-Path -LiteralPath $localSettings)) {
        $profileFile = Join-Path $PSScriptRoot 'settings.local.js'
        if (Test-Path -LiteralPath $profileFile) {
            Copy-Item -LiteralPath $profileFile -Destination $localSettings
        } else {
            [IO.File]::WriteAllText($localSettings,'window.BaySettings({});')
        }
    }
    python (Join-Path $PSScriptRoot 'manager.pyw') --pack
    if ($LASTEXITCODE -ne 0) {throw 'Character pack failed'}
    $files = 'rigs.js','characters.js','trips.js','crossing.js','snowman.js','pastimes.js','fauna.js','visitors.js','lightning.js','orchard.js','soil.js','gardening.js','winter-sports.js','trails.js','swim.js','skate.js','ornaments.js','wardrobe.js','LICENSE','NOTICE','director.js','props.js','theme.js','memory.js','display.js','world.js','project.json','preview.jpg','index.html','widgets.css','widgets.js','lens.js','app.js','art.js','shore.js','state.js','calendar.js','weather.js','geomagnetic.js','halloween.js','haunted.js','interaction.js','quotes.js','life.js','fir.js','peaks.js','precip.js','schema.js'
    $files += @(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'scenarios') -File -Filter '*.js' | ForEach-Object { 'scenarios\'+$_.Name })
    foreach ($file in $files) {
        $source=Join-Path $PSScriptRoot $file
        Copy-Item -LiteralPath $source -Destination (Join-Path $dest $file) -Force
        if ((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath (Join-Path $dest $file)).Hash) {throw "Copy failed: $file"}
    }
}
$project = Join-Path $dest 'project.json'
if (!(Test-Path -LiteralPath $project)) {throw "Missing project: $project"}
foreach ($number in $Monitors) {
    $control=Start-Process -FilePath $program -ArgumentList @('-control','openWallpaper','-file',('"' + $project + '"'),'-monitor',$number) -WorkingDirectory $Engine -WindowStyle Hidden -PassThru
    # A first launch remains the main Wallpaper Engine process.
    if ($control.WaitForExit(4000) -and $control.ExitCode -ne 0) {
        throw "Wallpaper Engine exited with code $($control.ExitCode)"
    }
    Start-Sleep -Milliseconds 500
}
Write-Output $project
