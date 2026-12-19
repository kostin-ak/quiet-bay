param(
  [ValidateRange(1,600)][int]$Seconds=12,
  [switch]$ShowDesktop,
  [ValidateRange(1,20)][int]$Runs=1
)
. (Join-Path $PSScriptRoot 'gpu.ps1')
if ($ShowDesktop) {
  $shell=New-Object -ComObject Shell.Application
  $shell.MinimizeAll()
}
try {
  Start-Sleep -Seconds 3
  $measurements=foreach($run in 1..$Runs){
    $r=Measure-BayWindow "run-$run" $Seconds
    [pscustomobject]@{
      duration=$r.seconds
      cpuPercent=$r.cpu
      gpu3DPercent=$r.gpu
      web3DPercent=$r.web
      engine3DPercent=$r.engine
      boardMHz=$r.MHz
      boardWatts=$r.W
      processes=$r.ids
    }
  }
  $measurements | ConvertTo-Json
} finally {
  if ($ShowDesktop){$shell.UndoMinimizeALL()}
}
