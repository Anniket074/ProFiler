@echo off
cd /d "%~dp0"
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
call npm run build
if errorlevel 1 exit /b 1
call npx cap sync android
cd android
call gradlew.bat assembleDebug
if errorlevel 1 exit /b 1
if not exist "%~dp0release" mkdir "%~dp0release"
copy /Y "%~dp0android\app\build\outputs\apk\debug\app-debug.apk" "%~dp0release\Workbench-Pro-1.0.0.apk"
echo.
echo Built: %~dp0release\Workbench-Pro-1.0.0.apk
pause
