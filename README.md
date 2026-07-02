# Skill Barter System

A full-stack platform where users exchange skills with each other instead of paying for lessons — teach what you know, learn what you don't. Built with the MERN stack, featuring real-time chat, a weighted matching algorithm, gamification, and GitHub/LeetCode-based skill verification.

**Live App:** [skill-barter-system-green.vercel.app](https://skill-barter-system-green.vercel.app)
**Repository:** [github.com/harsh-gautam-44/skill-barter-system](https://github.com/harsh-gautam-44/skill-barter-system)

> Demo login — Email: `aisha.raman@example.com` · Password: `Demo@1234`
> *(Backend runs on a free-tier instance and may take ~50 seconds to wake up on first load.)*

---

## Features

- **Authentication** — JWT-based auth with refresh token rotation
- **Profiles** — skill autocomplete, profile completeness indicator
- **Smart Matching** — weighted algorithm scoring skill overlap (35%), experience (20%), availability (20%), rating (15%), and response rate (10%)
- **Real-Time Chat** — Socket.io powered messaging with unread badges
- **Sessions** — book, accept, complete, cancel, or dispute skill-exchange sessions
- **Skill Verification** — connects to GitHub and LeetCode to verify claimed skills automatically
- **Gamification** — XP, levels, and badges to reward engagement
- **Notifications** — real-time in-app notification center
- **Reviews & Ratings** — post-session feedback system
- **Credit Economy** — earn and spend credits for sessions
- **Search & Discovery** — find members by name or skill across the platform
- **Public Profiles** — shareable profile pages for each user

---

## Tech Stack

**Frontend:** React (Vite), Redux Toolkit, Context API, React Router DOM v6
**Backend:** Node.js, Express, MongoDB Atlas, Mongoose
**Real-time:** Socket.io
**Auth:** JWT with refresh token rotation
**Other:** Multer (file uploads), Agenda.js (scheduled reminder emails), OpenAI embeddings (AI-assisted matching)

**Deployment:** Frontend on Vercel · Backend on Render · Database on MongoDB Atlas

---

## Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Feed — Discover Members
![Feed](screenshots/feed.png)

### Matches
![Matches](screenshots/matches.png)

### Profile
![Profile](screenshots/profile.png)

### Skill Verification
![Verify Skills](screenshots/verify.png)

---

## Running Locally

**Prerequisites:** Node.js, npm, a MongoDB Atlas connection string

```bash
# Clone the repo
git clone https://github.com/harsh-gautam-44/skill-barter-system.git
cd skill-barter-system

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

Create a `.env` file in `server/` with:
```
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_secret
JWT_REFRESH_SECRET=your_secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
CLIENT_URL=http://localhost:5173
```

Create a `.env` file in `client/` with:
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Run both servers:
```bash
# Terminal 1 — backend
cd server
npm start

# Terminal 2 — frontend
cd client
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Architecture Notes

Skills are stored as objects (`{ name, verified, verifiedBy, verificationData, _id }`) rather than plain strings, to support per-skill verification tracking. A shared utility (`extractSkillNames()`) is used consistently across the frontend and backend wherever skill names need to be displayed or compared, keeping skill-handling logic centralized and consistent.

---

## Author

Built by **Harsh Gautam** as a portfolio project.
