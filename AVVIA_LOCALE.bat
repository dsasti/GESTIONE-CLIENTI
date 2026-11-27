@echo off
cd /d "%~dp0"
echo Avvio server locale GESTIONE CLIENTI su http://localhost:3000 ...
start "" http://localhost:3000/login
npm run dev
pause
