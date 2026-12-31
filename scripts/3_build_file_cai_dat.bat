@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo ============================================================
echo   BUILD PHAN MEM: LOP HOC TIN v1.0 (by thanhpv)
echo ============================================================
if not exist node_modules call npm install
call npm run tauri build
echo.
echo File cai dat (.msi / .exe) nam trong:
echo   src-tauri\target\release\bundle\
pause
