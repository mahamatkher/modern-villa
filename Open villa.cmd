@echo off
cd /d "%~dp0build"
start "" http://localhost:5190/
node serve.mjs
