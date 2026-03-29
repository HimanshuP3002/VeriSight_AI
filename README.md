# VeriSight AI

VeriSight AI is a full-stack loan prediction demo with:

- a FastAPI backend in `app/`
- a Next.js frontend in `verisight-frontend/`

## Project Structure

```text
VeriSight-AI/
|-- app/                  # FastAPI app, model, and backend utilities
|-- verisight-frontend/   # Next.js frontend
|-- requirements.txt      # Python dependencies
|-- run-backend.ps1       # Windows backend start script
|-- start.sh              # Shell backend start script
|-- .env.example          # Example backend configuration
```

## Run the Backend

On Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-backend.ps1
```

On shell environments:

```bash
./start.sh
```

## Run the Frontend

```powershell
cd .\verisight-frontend
npm run dev
```

If the Next.js dev cache gets corrupted, run:

```powershell
cd .\verisight-frontend
npm run dev:clean
```
