@echo off
setlocal
chcp 65001 >nul
title AETHRION Pilot

where python >nul 2>nul
if errorlevel 1 (
  echo [HATA] Python 3 bulunamadi.
  echo Python 3.8 veya ustunu kur: https://www.python.org/downloads/
  echo Kurulumda "Add Python to PATH" secenegini acik birak.
  pause
  exit /b 1
)

echo [AETHRION] Gerekli bilesenler kontrol ediliyor...
python -m pip install --quiet --disable-pip-version-check pyautogui pillow pystray qrcode sounddevice pynput
if errorlevel 1 (
  echo.
  echo [HATA] Gerekli Python bilesenleri kurulamadi.
  echo Internet baglantisini kontrol et. Sonra bu dosyayi yeniden calistir.
  pause
  exit /b 1
)

echo [AETHRION] AETHRION Pilot aciliyor: Ctrl+Alt+Bosluk basili tut = konus.
python "%~dp0aethrion_agent.py" --pilot %*
set "AGENT_EXIT=%ERRORLEVEL%"
if not "%AGENT_EXIT%"=="0" (
  echo.
  echo [AETHRION] Ajan beklenmeyen bir hata ile kapandi. Hata metnini destek ekibine iletebilirsin.
  echo Cikis kodu: %AGENT_EXIT%
)
pause
exit /b %AGENT_EXIT%
