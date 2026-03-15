can you # CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Recappie is a recipe sharing platform. The stack is:
- **Backend**: FastAPI (Python) on port 8000
- **Frontend**: Express.js static file server + API proxy on port 80
- **Database**: SQLite3 (`recappie.db`)

## Commands

### Backend
```bash
# Install dependencies
pip install -r requirements.txt

# Run development server
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm start          # runs node server.js on port 80
```

## Architecture

### Request Flow
Browser → Express (port 80) → [proxied to] FastAPI (port 8000)

`frontend/server.js` serves static files from `frontend/public/` and proxies API calls to `http://localhost:8000`.

### Backend Structure
- `main.py` — 72+ FastAPI route handlers. Thin layer: validates JWT, calls functions from `recappie.py`, returns JSON.
- `recappie.py` — All database logic (~90 functions). Direct SQLite3 queries via `get_db_connection()`.
- `auth/auth_handler.py` — JWT sign/decode using config from `auth/config.ini`.

### Authentication
JWT tokens stored as `recappie` cookie (30-day expiry). Nearly every endpoint calls `get_chef_id_from_jwt(token)` from `recappie.py` to extract the user ID. The helper `get_chef_id_from_jwt()` returns the chef's integer ID or raises an exception on invalid token.

### Database Patterns
- SQLite3 with direct string-formatted queries (no ORM).
- **Dynamic tables**: Each recipe gets its own instruction table named `recappie_instructions_<recappie_id>`. This is created in `addNewRecappie()` and queried dynamically throughout.
- Some columns store serialized Python data as BLOBs.
- Schema reference: `data model.txt`.

### Media Handling
- Images: uploaded via multer in Express, processed with `sharp` (resize/convert), stored in `frontend/public/images/`.
- Videos: uploaded similarly, compressed to webm via `utils/video_compress.py` (calls FFmpeg subprocess).

### Email
- `sendEmail.py` — send to one user (Jinja2 templates in `emailTemplates/`).
- `sendEmail-all.py` — bulk send to all users.
- SMTP via IONOS (smtp.ionos.co.uk:587).

### Frontend Pages
Static HTML pages in `frontend/public/`. Client-side JS fetches data from the backend and populates the DOM. Shared utilities live in `frontend/public/functions.js`. Page-specific logic is in same-named `.js` files (e.g. `editrecappie.js`, `recappies.js`).

Key pages: `index.html`, `recappies.html` (browse feed), `editrecappie.html` (create/edit recipes), `cookbook.html` (user's recipes), `chef.html` (profile view), `account.html`.
