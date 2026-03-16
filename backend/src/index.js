require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const providerRoutes = require('./routes/providers');
const appointmentRoutes = require('./routes/appointments');
const consultationRoutes = require('./routes/consultations');
const resourceRoutes = require('./routes/resources');
const paymentRoutes = require('./routes/payments');
const recordRoutes = require('./routes/records');

// Import middleware
const { authenticate } = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');
const { auditLogger } = require('./middleware/auditLogger');

// Import database
const { pool } = require('./db/config');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Make io accessible to routes
app.set('io', io);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/users', authenticate, userRoutes);
app.use('/api/v1/providers', providerRoutes);
app.use('/api/v1/appointments', authenticate, appointmentRoutes);
app.use('/api/v1/consultations', authenticate, consultationRoutes);
app.use('/api/v1/resources', resourceRoutes);
app.use('/api/v1/payments', authenticate, paymentRoutes);
app.use('/api/v1/records', authenticate, recordRoutes);

// Audit logging for all API requests
app.use(auditLogger);

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Socket.io for real-time communication
const socketHandlers = require('./sockets');
socketHandlers(io);

// Set demo mode for development
if (!process.env.DEMO_MODE) {
  process.env.DEMO_MODE = 'true';
}

// Force stdout/stderr flush
const originalLog = console.log;
const originalError = console.error;
console.log = (...args) => {
  originalLog.apply(console, args);
  process.stdout.flush();
};
console.error = (...args) => {
  originalError.apply(console, args);
  process.stderr.flush();
};

// Start server
const PORT = process.env.PORT || 5000;

console.error('=== Starting MedConnect Server ===');

server.listen(PORT, (err) => {
  if (err) {
    console.error('Server failed to start:', err);
    process.exit(1);
  }
  console.error('Server started on port', PORT);
  console.error('Demo Mode:', process.env.DEMO_MODE === 'true' ? 'Enabled' : 'Disabled');
  console.error('=================================');
});

module.exports = { app, server, io };
