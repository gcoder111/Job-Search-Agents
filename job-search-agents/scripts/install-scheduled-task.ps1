param(
  [string]$TaskName = "JobSearchAgentsBatch",
  [string]$StartTime = "09:00"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Split-Path -Parent $scriptDir
$runnerPath = Join-Path $scriptDir "run-job-search.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-ExecutionPolicy Bypass -File `"$runnerPath`" --cached"
$trigger = New-ScheduledTaskTrigger -Daily -DaysInterval 3 -At $StartTime
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description "Runs the job-search-agents batch workflow every 3 days from $workspaceRoot." -Force | Out-Null

Write-Output "Scheduled task '$TaskName' registered to run every 3 days at $StartTime."
