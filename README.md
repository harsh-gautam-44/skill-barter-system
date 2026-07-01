# Skill Barter System

A full-stack MERN skill barter platform where users can offer skills, find matches, exchange sessions, earn credits, and chat in real time.

## Tech Stack

- **Frontend:** React.js (Vite), React Router DOM v6, Redux Toolkit, Socket.io-client
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.io
- **Auth:** JWT (access + refresh tokens)
- **File Upload:** Multer
- **Jobs:** Agenda.js
- **Email:** Nodemailer + Mailtrap (dev)

## Project Structure

```
skill-barter/
├── client/          # React frontend (Vite)
├── server/          # Express backend
├── .kiro/           # Kiro configuration and steering files
└── package.json     # Root package.json for running both apps
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository
2. Install all dependencies:

```bash
npm run install:all
```

Or install manually:

```bash
# Install root dependencies
npm install

# Install client dependencies
cd client
npm install

# Install server dependencies
cd ../server
npm install
```

### Environment Variables

#### Client (.env in client/)
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

#### Server (.env in server/)
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/skillbarter
JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
CLIENT_URL=http://localhost:5173
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USER=your_mailtrap_user
MAIL_PASS=your_mailtrap_pass
```

### Running the Application

**Development mode (runs both client and server):**
```bash
npm run dev
```

**Run separately:**

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

### Building for Production

```bash
npm run build
```

## Development Guidelines

- All React/JSX files go in `client/src/`
- All Express/Node files go in `server/`
- Client and server have separate `package.json` files
- No cross-imports between client and server
- Communication only via HTTP/WebSocket APIs

See `.kiro/steering/conventions.md` and `.kiro/steering/project-structure.md` for detailed coding conventions.

## License

ISC
