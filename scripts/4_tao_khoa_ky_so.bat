@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo ============================================================
echo   TAO CAP KHOA KY SO BAO MAT (ED25519) CHO LOP HOC TIN
echo ============================================================
echo.
if not exist node_modules call npm install
mkdir "%USERPROFILE%\.tauri" 2>nul
echo Hay nhap mat khau bao ve khoa (hoac bam Enter de de trong):
call npm run tauri signer generate -- -w "%USERPROFILE%\.tauri\lop-hoc-tin.key"
echo.
echo ============================================================
echo Da tao xong 2 tep trong thu muc: %USERPROFILE%\.tauri\
echo  - lop-hoc-tin.key.pub : Public Key (dan vao tauri.conf.json)
echo  - lop-hoc-tin.key     : Private Key (dan vao GitHub Secret)
echo ============================================================
explorer "%USERPROFILE%\.tauri"
pause
