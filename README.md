# VYNORA — Micro-Influencer Marketing Platform

VYNORA connects growing local businesses with hyper-local micro-influencers for affordable, targeted social media collaborations. Built as a university Final Year Project (BSCS) targeting Pakistan (piloted in Peshawar, Islamabad, and Lahore).

## Technology Stack
- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS v3, React Router v6.
- **Backend**: Node.js, Express.js REST API.
- **Database**: MySQL 8.x / MariaDB (via XAMPP).
- **Authentication**: Signed HttpOnly Cookies (`SameSite=Lax`), `bcryptjs`.
- **Architecture**: Minimal, zero-bloat modular structure.

## Quick Start Guide

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [XAMPP](https://www.apachefriends.org/) with Apache and MySQL started

### 2. Setup
Install all dependencies:
```bash
npm run install:all
```

Ensure MySQL is running in XAMPP on port 3306. The database `vynora_db` will be auto-created on initial server startup.

### 3. Running the Application
Open two terminals or run:
```bash
# Terminal 1 — Start REST API backend (Port 5000)
npm run dev:server

# Terminal 2 — Start Frontend SPA (Port 5173)
npm run dev:client
```

Visit [http://localhost:5173](http://localhost:5173) in your browser.

## Documentation
- [Project Plan](docs/PROJECT_PLAN.md)
- [Architecture & Tech Decisions](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [API Endpoints](docs/API.md)
- [Implementation Roadmap](docs/IMPLEMENTATION_ROADMAP.md)
- [Testing & Quality Assurance](docs/TESTING.md)
