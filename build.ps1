# Excalidraw Desktop — Build script (PowerShell 5.1 compatible)
$MSVC    = "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Tools\MSVC\14.43.34808"
$SDK     = "C:\Program Files (x86)\Windows Kits\10"
$SDK_VER = "10.0.19041.0"

# Set full MSVC environment
$env:INCLUDE = "$MSVC\include;" +
               "$SDK\include\$SDK_VER\ucrt;" +
               "$SDK\include\$SDK_VER\um;" +
               "$SDK\include\$SDK_VER\shared;" +
               "$SDK\include\$SDK_VER\winrt"

$env:LIB     = "$MSVC\lib\x64;" +
               "$SDK\lib\$SDK_VER\ucrt\x64;" +
               "$SDK\lib\$SDK_VER\um\x64"

$env:Path    = "$MSVC\bin\HostX64\x64;" +
               "C:\Program Files\LLVM\bin;" +
               "$env:USERPROFILE\.cargo\bin;" +
               "C:\Program Files\nodejs;" +
               $env:Path

$env:VCINSTALLDIR        = "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\"
$env:VCToolsInstallDir   = "$MSVC\"
$env:WindowsSdkDir       = "$SDK\"
$env:WindowsSDKVersion   = "$SDK_VER\"
$env:VSCMD_ARG_TGT_ARCH  = "x64"
$env:VSCMD_ARG_HOST_ARCH = "x64"
$env:Platform            = "x64"

# Sanity checks
Write-Host "=== Environment check ==="
$cl = Get-Command cl.exe -ErrorAction SilentlyContinue
if ($cl) { Write-Host "cl.exe    : $($cl.Source)" } else { Write-Host "cl.exe    : NOT FOUND" }
Write-Host "rustc     : $(rustc --version 2>&1)"
Write-Host "msvcrt.lib: $(Test-Path "$MSVC\lib\x64\msvcrt.lib")"
Write-Host "excpt.h   : $(Test-Path "$MSVC\include\excpt.h")"
Write-Host ""

Set-Location "D:\excalidraw"
Write-Host "=== Starting Tauri build ==="
& npm run tauri -- build --no-bundle 2>&1
$code = $LASTEXITCODE
Write-Host ""
Write-Host "=== Build exit code: $code ==="
exit $code
