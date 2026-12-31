@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo ============================================================
echo   DAY MA NGUON VA PHAT HANH LEN GITHUB
echo   Repo: https://github.com/thanhpv224/lop-hoc-tin
echo ============================================================
echo.

if not exist .git (
    git init --object-format=sha256
    git branch -M main
    git remote add origin https://github.com/thanhpv224/lop-hoc-tin.git
)

rem Tu dong khai bao ten & email Git cho repo nay neu chua co
git config user.name >nul 2>&1 || git config user.name "thanhpv"
git config user.email >nul 2>&1 || git config user.email "thanhpv224@users.noreply.github.com"

set /p VER=Nhap so phien ban muon phat hanh (VD: v1.0.0, bam Enter de dung v1.0.0): 
if "%VER%"=="" set VER=v1.0.0
if /i not "%VER:~0,1%"=="v" set VER=v%VER%

echo.
echo Dang dong goi commit va day len GitHub voi nhan %VER%...
git add .
git commit -m "Release %VER% - Lop Hoc Tin (by thanhpv)"
git push -u origin main
if errorlevel 1 (
    echo.
    echo LOI: Khong day duoc len GitHub. Hay kiem tra dang nhap GitHub roi thu lai!
    pause
    exit /b 1
)

git tag -f %VER%
git push -f origin %VER%
if errorlevel 1 (
    echo.
    echo LOI: Khong day duoc nhan (tag) %VER% len GitHub!
    pause
    exit /b 1
)

echo.
echo ============================================================
echo THANH CONG! Ma nguon va nhan %VER% da len GitHub!
echo Mo trinh duyet vao link sau de xem tien trinh build tu dong:
echo   https://github.com/thanhpv224/lop-hoc-tin/actions
echo ============================================================
start https://github.com/thanhpv224/lop-hoc-tin/actions
pause
