# VYNORA — Testing Guide & Verification Checklist

## Phase 1 Verification Checklist
- [x] Node.js v24+ and npm installed and verified.
- [x] MySQL server active on port 3306 (XAMPP).
- [x] Server initialization script created and tested.
- [x] Database `vynora_db` auto-created if not exists.
- [x] Vite React client builds without errors (`npm run build`).
- [x] Health check endpoint `GET /api/v1/health` verified.

## Quick Commands
- Start Server: `npm --prefix server run dev` (Runs on http://localhost:5000)
- Start Client: `npm --prefix client run dev` (Runs on http://localhost:5173)
- Check Health: `curl http://localhost:5000/api/v1/health`
