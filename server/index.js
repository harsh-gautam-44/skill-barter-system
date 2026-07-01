require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const agenda = require('./config/agenda');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Initialize Agenda.js
require('./jobs/reminder.job')(agenda);
(async () => {
  await agenda.start();
  console.log('Agenda.js started');
})();

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

// Initialize Socket.io handlers
require('./socket/socket.handler')(io);

// Make io available to controllers via app.set
app.set('io', io);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running' });
});

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/matches', require('./routes/match.routes'));
app.use('/api/credits', require('./routes/credit.routes'));
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/sessions', require('./routes/session.routes'));
app.use('/api/feed', require('./routes/feed.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/gamification', require('./routes/gamification.routes'));
app.use('/api/verify', require('./routes/verification.routes'));
app.use('/api/ai', require('./routes/ai.routes'));
// app.use('/api/admin', require('./routes/admin.routes'));

// Error handler (must be last)
app.use(errorHandler);

// Start server with Socket.io
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
