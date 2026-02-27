<#
Start-all.ps1
PowerShell helper to install dependencies and start server and client in separate terminals.

Usage: Run this script from the repository root (smart-od-system). It requires Node.js (npm) available in PATH.
If Node is missing, the script will print instructions (and attempt winget install if you choose to).
#>

function Ensure-Node {
    $node = Get-Command node -ErrorAction SilentlyContinue
    if ($null -eq $node) {
        Write-Host "Node.js (npm) is not found in PATH." -ForegroundColor Yellow
        Write-Host "Install Node.js LTS from https://nodejs.org/ or run 'winget install OpenJS.NodeJS.LTS' if you have winget." -ForegroundColor Cyan
        $choice = Read-Host "Attempt to install Node.js via winget now? (y/N)"
        if ($choice -eq 'y' -or $choice -eq 'Y') {
            if (Get-Command winget -ErrorAction SilentlyContinue) {
                Write-Host "Installing Node.js LTS via winget..." -ForegroundColor Green
                Start-Process -FilePath winget -ArgumentList 'install','-e','--id','OpenJS.NodeJS.LTS' -NoNewWindow -Wait
                Write-Host "Please restart this PowerShell session after installation and re-run this script." -ForegroundColor Green
            } else {
                Write-Host "winget not found. Please install Node.js manually from https://nodejs.org/" -ForegroundColor Red
            }
        }
        exit 1
    }
}

function Start-TerminalProcess($workDir, $command) {
    $psCmd = "cd `"$workDir`"; $command"
    Start-Process -FilePath powershell -ArgumentList '-NoExit','-Command',$psCmd
}

Write-Host "Preparing to start Smart OD server and client..." -ForegroundColor Cyan
Ensure-Node

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not (Test-Path (Join-Path $root 'server'))) { Write-Host "Cannot find server folder in $root"; exit 1 }
if (-not (Test-Path (Join-Path $root 'client'))) { Write-Host "Cannot find client folder in $root"; exit 1 }

Write-Host "Installing server dependencies..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'server')
npm install
Pop-Location

Write-Host "Installing client dependencies..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'client')
npm install
Pop-Location

Write-Host "Starting server and client in new PowerShell windows..." -ForegroundColor Green
Start-TerminalProcess (Join-Path $root 'server') 'npm run dev'
Start-TerminalProcess (Join-Path $root 'client') 'npm start'

Write-Host "Started. Two new PowerShell windows should be open for server and client." -ForegroundColor Green
