param(
    [switch]$Restore,
    [switch]$FilesOnly,
    [int[]]$Monitors,
    [string]$Engine,
    [string]$RestoreProject
)
$ErrorActionPreference = 'Stop'

function Invoke-Installation([string[]]$Command) {
    $result = & python -B -m studio.installation @Command
    if ($LASTEXITCODE -ne 0) { throw 'Wallpaper Engine project operation failed' }
    return ($result | ConvertFrom-Json)
}

$engineArgument = @()
if ($PSBoundParameters.ContainsKey('Engine')) { $engineArgument += "--engine=$Engine" }
if (!$Restore -and $PSBoundParameters.ContainsKey('RestoreProject')) {
    throw '-RestoreProject requires -Restore'
}

Push-Location -LiteralPath $PSScriptRoot
try {
    if ($Restore) {
        if (!$RestoreProject) { $RestoreProject = $env:SCENE_HARBOR_RESTORE_PROJECT }
        $installation = Invoke-Installation -Command (@('restore', "--restore-project=$RestoreProject") + $engineArgument)
    } else {
        $installation = Invoke-Installation -Command (@('locate') + $engineArgument)
        & (Join-Path $PSScriptRoot 'tools/sync-scenarios.ps1')
        & python -B (Join-Path $PSScriptRoot 'manager.pyw') --pack
        if ($LASTEXITCODE -ne 0) { throw 'Studio asset pack failed' }
        $installation = Invoke-Installation -Command @('install', "--engine=$($installation.engine)")
    }
} finally {
    Pop-Location
}

$project = $installation.project
if ($FilesOnly) {
    Write-Output $project
    return
}
if ($null -eq $Monitors -or $Monitors.Count -eq 0) {
    Add-Type -AssemblyName System.Windows.Forms
    $Monitors = 0..([System.Windows.Forms.Screen]::AllScreens.Count - 1)
}
$program = Join-Path $installation.engine 'wallpaper64.exe'
foreach ($number in $Monitors) {
    $control = Start-Process -FilePath $program -ArgumentList @('-control','openWallpaper','-file',('"' + $project + '"'),'-monitor',$number) -WorkingDirectory $installation.engine -WindowStyle Hidden -PassThru
    # A first launch remains the main Wallpaper Engine process.
    if ($control.WaitForExit(4000) -and $control.ExitCode -ne 0) {
        throw "Wallpaper Engine exited with code $($control.ExitCode)"
    }
    Start-Sleep -Milliseconds 500
}
Write-Output $project
