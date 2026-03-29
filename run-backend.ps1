$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$pythonExe = Join-Path $projectRoot ".env\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Project virtual environment not found at .env\Scripts\python.exe"
}

Set-Location $projectRoot
& $pythonExe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
