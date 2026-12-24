@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    py -3 -m venv .venv || python -m venv .venv || goto failed
)
".venv\Scripts\python.exe" -c "import flask, waitress" 2>nul || ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto failed
".venv\Scripts\python.exe" app.py --open
:failed
pause
