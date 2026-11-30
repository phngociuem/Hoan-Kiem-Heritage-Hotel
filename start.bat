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

echo [INFO] Dang khoi chay server tai http://localhost:3000 ...
echo [INFO] Khi sua HTML/CSS trong public\, chi can F5 trinh duyet (khong can tat cmd).
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
call npm.cmd run dev
if errorlevel 1 (
  echo [LOI] Server da dung dot ngot. Vui long kiem tra lai SQL Server va file .env.
  pause
)
