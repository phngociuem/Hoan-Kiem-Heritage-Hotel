@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo [INFO] Dang nap lai 4 file SQL khoi tao va lam sach du lieu mau...
call npm.cmd run db:init
if errorlevel 1 (
  echo.
  echo [LOI] Khoi tao CSDL that bai. Hay kiem tra SQL Server va cau hinh .env.
  pause
  exit /b 1
)

echo.
echo [OK] CSDL da duoc lam sach va khoi tao thanh cong!
pause
