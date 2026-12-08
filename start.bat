@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo [INFO] Da tao file .env tu .env.example
  )
)

if not exist "node_modules" (
  echo [INFO] Lan dau chay: dang cai dat thu vien npm...
  call npm.cmd install
  if errorlevel 1 (
    echo [LOI] Cai dat npm that bai. Vui long kiem tra Node.js LTS.
    pause
    exit /b 1
  )
)

echo [INFO] Dang khoi chay server va cho san sang (trinh duyet se tu mo sau khi ket noi xong)...
echo [INFO] Khi sua HTML/CSS trong public\, chi can F5 trinh duyet (khong can tat cmd).
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "$p=3000; if(Test-Path '.env'){ $m = Select-String -Path '.env' -Pattern '^\s*PORT\s*=\s*(\d+)' | Select-Object -First 1; if($m){ $p = [int]$m.Matches.Groups[1].Value } }; $u = 'http://127.0.0.1:' + $p + '/api/health'; $openUrl = 'http://localhost:' + $p; for($i=0; $i -lt 150; $i++){ try { $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2; Start-Process $openUrl; exit 0 } catch [System.Net.WebException] { if($_.Exception.Response -ne $null){ Start-Process $openUrl; exit 0 } }; Start-Sleep -Milliseconds 300 }"
call npm.cmd run dev
if errorlevel 1 (
  echo [LOI] Server da dung dot ngot. Vui long kiem tra lai SQL Server va file .env.
  pause
)
