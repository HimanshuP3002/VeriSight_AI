#!/usr/bin/env sh

if [ -x ".env/Scripts/python.exe" ]; then
  .env/Scripts/python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
elif [ -x ".env/bin/python" ]; then
  .env/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
else
  python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
fi
