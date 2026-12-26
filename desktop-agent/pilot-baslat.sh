#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "Python 3 gerekli."; exit 1; }
python3 -m pip install --user --quiet pyautogui pillow pystray qrcode sounddevice pynput 2>/dev/null || echo "(pyautogui kurulamadı: fare/klavye/ekran komutları çalışmaz, diğerleri çalışır)"
exec python3 aethrion_agent.py --pilot "$@"
