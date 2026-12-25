@echo off
rem Starts MySQL, the VYNORA server and the website, each only if it is not running yet, then opens the site.
cd /d "%~dp0"

call :running 3306
if errorlevel 1 (
  if not exist "..\..\mysql_start.bat" (
    echo MySQL is not running. Start it in XAMPP, then open this file again.
    pause
    exit /b 1
  )
  echo Starting MySQL...
  start "MySQL - keep open" /min cmd /c "..\..\mysql_start.bat"
  call :wait 3306
)

call :running 5000
if errorlevel 1 (
  echo Starting the server...
  start "VYNORA server - keep open" /min cmd /k npm run dev:server
  call :wait 5000
)

call :running 5173
if errorlevel 1 (
  echo Starting the website...
  start "VYNORA website - keep open" /min cmd /k npm run dev:client
  call :wait 5173
)

for %%P in (3306 5000 5173) do (
  call :running %%P
  if errorlevel 1 (
    echo.
    echo Something did not start on port %%P. Look for the error in its window in the taskbar.
    pause
    exit /b 1
  )
)

echo VYNORA is running.
start "" http://localhost:5173
exit /b 0

:running
netstat -ano -p TCP | findstr /r /c:":%1 .*LISTENING" >nul && exit /b 0
netstat -ano -p TCPv6 | findstr /r /c:":%1 .*LISTENING" >nul
exit /b

rem Waits up to about 20 seconds
:wait
for /l %%I in (1,1,20) do (
  call :running %1
  if not errorlevel 1 exit /b 0
  ping -n 2 127.0.0.1 >nul
)
exit /b
