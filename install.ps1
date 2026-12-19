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
    & (Join-Path $PSScriptRoot 'tools/sync-scenarios.ps1')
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
    $files = 'characters.js','project.json','preview.jpg','index.html','LICENSE','NOTICE'
    foreach ($folder in 'src','scenarios') {
        $base = Join-Path $PSScriptRoot $folder
        $files += @(Get-ChildItem -LiteralPath $base -File -Recurse |
            Where-Object { $_.Extension -in '.js','.css' } |
            ForEach-Object { $_.FullName.Substring($PSScriptRoot.Length + 1) })
    }
    foreach ($file in $files) {
        $source=Join-Path $PSScriptRoot $file
        $directory = Split-Path (Join-Path $dest $file) -Parent
        if (!(Test-Path -LiteralPath $directory)) {
            New-Item -ItemType Directory -Path $directory -Force | Out-Null
        }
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
