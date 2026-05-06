param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$RunnerArgs
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Split-Path -Parent $scriptDir

Push-Location $workspaceRoot
try {
  & node .\app\run.js @RunnerArgs
  exit $LASTEXITCODE
}
finally {
  Pop-Location
}
