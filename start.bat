@echo off
cd /d "%~dp0"
echo Starting the server. Open http://localhost:8000 in your browser.
echo Keep this window open. Press Ctrl+C to stop.
python main.py
if errorlevel 1 pause
