@echo off
setlocal
cd /d "%~dp0"

python -m PyInstaller --noconfirm --clean --onedir --name BKS-MIS ^
  --add-data "templates;templates" ^
  --add-data "static;static" ^
  --add-data "instance\school.db;instance" ^
  desktop_launcher.py
if errorlevel 1 (
  echo Build failed. Check that Python requirements and PyInstaller are installed.
  pause
  exit /b 1
)

echo Build complete: dist\BKS-MIS\BKS-MIS.exe
echo Zip the whole dist\BKS-MIS folder to share the app.
pause
