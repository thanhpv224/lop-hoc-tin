@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo Dang cai dat thu vien frontend (neu chua co)...
if not exist node_modules call npm install
echo Dang chay thu Lop Hoc Tin (Tauri v2 Dev)...
call npm run tauri dev
pause
