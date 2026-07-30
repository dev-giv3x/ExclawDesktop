@echo off
setlocal enabledelayedexpansion

echo Setting up MSVC environment...
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvarsall.bat" x64
if errorlevel 1 (
    echo ERROR: vcvarsall.bat failed
    exit /b 1
)

echo cl.exe version:
cl.exe 2>&1 | findstr /i "Microsoft"

echo LIB=%LIB%
echo INCLUDE first 200 chars:
set INCLUDE_SHORT=%INCLUDE:~0,200%
echo %INCLUDE_SHORT%

set PATH=%USERPROFILE%\.cargo\bin;%PATH%
set PATH=C:\Program Files\nodejs;%PATH%

echo.
echo === Building Excalidraw Desktop ===
cd /d D:\excalidraw
npm run tauri -- build
set BUILD_EXIT=%errorlevel%
echo.
echo Build finished with exit code: %BUILD_EXIT%
exit /b %BUILD_EXIT%
