$ErrorActionPreference='Stop'
$processIds=$null
if (-not ('BayTelemetry' -as [type])) {
Add-Type '
using System;
using System.Runtime.InteropServices;
public static class BayTelemetry {
 [DllImport("nvml.dll")] static extern int nvmlInit_v2();
 [DllImport("nvml.dll")] static extern int nvmlDeviceGetHandleByIndex_v2(uint index,out IntPtr device);
 [DllImport("nvml.dll")] static extern int nvmlDeviceGetClockInfo(IntPtr device,uint type,out uint mhz);
 [DllImport("nvml.dll")] static extern int nvmlDeviceGetPowerUsage(IntPtr device,out uint mw);
 static IntPtr dev;
 public static bool Init(){try{return nvmlInit_v2()==0 && nvmlDeviceGetHandleByIndex_v2(0,out dev)==0;}catch(DllNotFoundException){return false;}}
 public static double Clock(){uint x;return nvmlDeviceGetClockInfo(dev,0,out x)==0?x:Double.NaN;}
 public static double Watts(){uint x;return nvmlDeviceGetPowerUsage(dev,out x)==0?x/1000.0:Double.NaN;}
}'
}
$hasNvml=[BayTelemetry]::Init()
function Get-BayUsage {
 if($processIds) {
   $tasks=@(Get-Process -Id $processIds -ErrorAction SilentlyContinue | Sort-Object -Property Id)
   if (!$tasks.Count) { throw 'No browser processes left' }
   $web=$tasks.Id
   $hostIds=@()
 } else {
   $tasks=@(Get-Process -Name wallpaper64,webwallpaper64)
   $web=$tasks.Where({$_.ProcessName -eq 'webwallpaper64'}).Id
   $hostIds=$tasks.Where({$_.ProcessName -eq 'wallpaper64'}).Id
 }
 $browser=0.0; $hostGpu=0.0; $sampleTime=0
 foreach($e in (Get-CimInstance Win32_PerfRawData_GPUPerformanceCounters_GPUEngine)){
  if($e.Name -notmatch '^pid_(\d+)_.*engtype_3D$'){continue}
  $procId=[int]$Matches[1]
  if($web -contains $procId){$browser+=$e.RunningTime}
  elseif($hostIds -contains $procId){$hostGpu+=$e.RunningTime}
  else{continue}
  $sampleTime=$e.Timestamp_Sys100NS/1e7
 }
 if(!$sampleTime){throw 'No GPU 3D data'}
 [pscustomobject]@{t=$sampleTime;cpu=($tasks|Measure-Object CPU -Sum).Sum;web=$browser/1e7;engine=$hostGpu/1e7;ids=$tasks.Id -join ','}
}
function Measure-BayWindow([string]$Label,[double]$Seconds){
 $a=Get-BayUsage
 $samples=for($i=0;$i -lt [int]($Seconds*4);$i++){
   if($hasNvml){[pscustomobject]@{clock=[BayTelemetry]::Clock();watts=[BayTelemetry]::Watts()}}
   Start-Sleep -Milliseconds 245
 }
 $b=Get-BayUsage
 if ($a.ids -ne $b.ids){throw 'Wallpaper processes changed'}
 $dt=$b.t-$a.t
 $web=100*($b.web-$a.web)/$dt
 $engine=100*($b.engine-$a.engine)/$dt
 [pscustomobject]@{
   mode=$Label
   seconds=[math]::Round($dt,2)
   cpu=[math]::Round(100*($b.cpu-$a.cpu)/$dt/[Environment]::ProcessorCount,2)
   web=[math]::Round($web,2)
   engine=[math]::Round($engine,2)
   gpu=[math]::Round($web+$engine,2)
   MHz=$(if($hasNvml){[math]::Round(($samples|Measure-Object clock -Average).Average)})
   W=$(if($hasNvml){[math]::Round(($samples|Measure-Object watts -Average).Average,2)})
   ids=$a.ids
 }
}
