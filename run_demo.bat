@echo off
setlocal
cd /d "%~dp0"
set "DATABASE_URL=sqlite:///school.db"
echo Starting Barakah Kunda School demo using the included SQLite database...
echo Demo staff password: School123!
echo Open http://localhost:5000 after the server starts.
python app.py
echo.
echo The demo server has stopped.
pause
