@echo off
chcp 65001 >nul
where python >nul 2>nul || (echo Python 3 gerekli: https://www.python.org/downloads/ ^(kurarken "Add to PATH" kutusunu isaretle^) & pause & exit /b 1)
python -m pip install --quiet --disable-pip-version-check pyautogui pillow pystray qrcode sounddevice
python "%~dp0aethrion_agent.py" %*
pause
