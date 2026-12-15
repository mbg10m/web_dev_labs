# Chess Hub

Fullstack chess web application built with Node.js, Express, TypeScript, Prisma 6, MySQL, React, Vite, and Tailwind CSS.

## Project Structure

- `server/` — Express + TypeScript REST API, JWT authentication (`bcrypt` + `jsonwebtoken`), and Prisma 6 (`MySQL`)
- `client/` — React + Vite + TypeScript frontend with Tailwind CSS, `chess.js`, local pass-and-play, offline alpha-beta bot, PGN analysis, and match history

## Local Setup

### 1. Database (`MySQL`)

Ensure MySQL is running on `localhost:3306` and create the database if needed:

```sql
CREATE DATABASE IF NOT EXISTS chess_hub;
```

Copy `server/.env.example` to `server/.env` and set your `DATABASE_URL` and `JWT_SECRET`.

> **PostgreSQL fallback:** If MySQL is not available, set `provider = "postgresql"` in `server/prisma/schema.prisma`, update `DATABASE_URL` in `server/.env`, and run `npx prisma generate && npx prisma migrate dev`.

### 2. Backend (`server/`)

```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

The API listens on `http://localhost:4000` (health check: `GET /api/health`).

### 3. Frontend (`client/`)

Copy `client/.env.example` to `client/.env` (defaults to `VITE_API_URL="http://localhost:4000/api"`):

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
