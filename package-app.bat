@echo off
REM Windows Packaging Script for Unified Desktop Messaging
REM This script will build a complete Windows installer

title Unified Desktop Messaging - Windows Packaging

echo.
echo ================================================================
echo    📱 Unified Desktop Messaging - Windows Packaging
echo ================================================================
echo.

REM Check if Node.js is installed
echo 🔍 Checking prerequisites...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed or not in PATH
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

REM Check if npm is available  
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not available
    pause
    exit /b 1
)

echo ✅ Node.js and npm are available
echo.

REM Setup packaging configuration
echo 📦 Setting up packaging configuration...
node package-for-windows.js
if %errorlevel% neq 0 (
    echo ❌ Failed to setup packaging configuration
    pause
    exit /b 1
)
echo.

REM Convert icon
echo 🎨 Setting up application icon...
powershell -ExecutionPolicy Bypass -File convert-icon.ps1
echo.

REM Check if icon was created
if not exist "icons\app-icon.ico" (
    echo ⚠️  Warning: App icon not found!
    echo.
    echo Please complete icon setup:
    echo 1. Save your icon as 'app-icon.png'
    echo 2. Run: powershell -ExecutionPolicy Bypass -File convert-icon.ps1
    echo 3. Or manually place 'app-icon.ico' in the icons folder
    echo.
    echo Continue building without icon? (y/n)
    set /p continue=
    if /i not "%continue%"=="y" (
        echo.
        echo ℹ️  Build cancelled - please set up your icon first
        pause
        exit /b 1
    )
) else (
    echo ✅ Application icon ready
)

echo.
echo 📥 Installing dependencies...
npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    echo.
    echo Try running: npm cache clean --force
    echo Then run this script again
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully
echo.

REM Clean previous builds
echo 🧹 Cleaning previous builds...
if exist "dist" (
    rmdir /s /q "dist" 2>nul
)

echo.
echo 🔨 Building Windows installer...
echo This may take a few minutes...
echo.

npm run build:win
if %errorlevel% neq 0 (
    echo.
    echo ❌ Build failed!
    echo.
    echo Common solutions:
    echo 1. Check if antivirus is blocking the build
    echo 2. Run as administrator
    echo 3. Check available disk space
    echo 4. Try: npm run clean then run this script again
    echo.
    pause
    exit /b 1
)

echo.
echo ================================================================
echo    🎉 BUILD COMPLETED SUCCESSFULLY! 
echo ================================================================
echo.

REM Show build results
if exist "dist" (
    echo 📁 Build artifacts created in 'dist' folder:
    echo.
    
    dir /b "dist\*.exe" 2>nul | findstr /i "setup" >nul
    if not errorlevel 1 (
        for %%f in ("dist\*Setup*.exe") do (
            echo    ✅ Full Installer: %%~nxf
        )
    )
    
    dir /b "dist\*.exe" 2>nul | findstr /i "portable" >nul  
    if not errorlevel 1 (
        for %%f in ("dist\*Portable*.exe") do (
            echo    ✅ Portable Version: %%~nxf
        )
    )
    
    echo.
    echo 📊 Build Summary:
    for %%f in ("dist\*.exe") do (
        echo    📦 %%~nxf (%%~zf bytes)
    )
) else (
    echo ⚠️  No dist folder found - build may have failed
)

echo.
echo 🚀 Your Unified Desktop Messaging app is ready!
echo.
echo 📋 What you can do now:
echo    1. Test the installer on this machine
echo    2. Share the installer with other users  
echo    3. Create a GitHub release for distribution
echo    4. The portable version runs without installation
echo.

REM Open dist folder if it exists
if exist "dist" (
    echo 📂 Opening dist folder...
    start "" "dist"
)

echo.
echo Press any key to exit...
pause >nul
