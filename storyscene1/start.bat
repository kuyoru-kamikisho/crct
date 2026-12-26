@echo off
chcp 65001 >nul
title 雪谷圣诞问卷 Galgame 启动器
echo ============================================
echo   雪谷圣诞问卷 · 奇波们的秘密榜单
echo   正在启动本地服务器 http://localhost:8765
echo ============================================
start "" "http://localhost:8765"
python -m http.server 8765 --directory "%~dp0"
