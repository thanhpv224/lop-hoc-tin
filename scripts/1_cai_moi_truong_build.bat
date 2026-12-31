@echo off
chcp 65001 >nul
echo ============================================================
echo   LỚP HỌC TIN (by thanhpv) — Cài đặt môi trường build & GitHub
echo ============================================================
echo.
echo Dang cai dat qua winget (chay 1 lan duy nhat):
echo  1. Git (de day ma nguon len GitHub)
echo  2. Node.js LTS (de chay giao dien & tao khoa ky so Tauri)
echo  3. Rustup + Visual Studio C++ Build Tools (de build thu tren may)
echo.
winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Rustlang.Rustup -e --accept-source-agreements --accept-package-agreements
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --override "--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-source-agreements --accept-package-agreements
echo.
echo Hoan tat! Hay KHOI DONG LAI MAY (hoac mo lai cua so moi)
echo roi chay tiep buoc 4_tao_khoa_ky_so.bat.
pause
