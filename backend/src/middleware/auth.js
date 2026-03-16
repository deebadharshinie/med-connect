const jwt = require('jsonwebtoken');
const { pool } = require('../db/config');

const JWT_SECRET = process.env.JWT_SECRET || 'medconnect-secret-key-change-in-production';
const JWT_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

// Demo users for authentication in demo mode
const DEMO_USERS = {
  'demo-patient-1': { id: 'demo-patient-1', email: 'patient@demo.com', role: 'patient', status: 'active' },
  'demo-provider-1': { id: 'demo-provider-1', email: 'provider@demo.com', role: 'provider', status: 'active' },
  'demo-chw-1': { id: 'demo-chw-1', email: 'chw@demo.com', role: 'chw', status: 'active' },
  'demo-admin-1': { id: 'demo-admin-1', email: 'admin@demo.com', role: 'admin', status: 'active' }
};

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );

  const refreshToken = jwt.sign(
    { id: user.id, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );

  return { accessToken, refreshToken };
};

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      
      // Demo mode - check if it's a demo user
      if (isDemoMode() && decoded.id && decoded.id.startsWith('demo-')) {
        const demoUser = DEMO_USERS[decoded.id];
        if (demoUser) {
          req.user = demoUser;
          return next();
        }
      }
      
      // Get user from database to ensure still active
      const result = await pool.query(
        'SELECT id, email, role, status FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'User not found' });
      }

      const user = result.rows[0];
      
      if (user.status !== 'active') {
        return res.status(401).json({ error: 'Account is not active' });
      }

      req.user = user;
      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized for this action' });
    }

    next();
  };
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      
      // Demo mode - check if it's a demo user
      if (isDemoMode() && decoded.id && decoded.id.startsWith('demo-')) {
        const demoUser = DEMO_USERS[decoded.id];
        if (demoUser) {
          req.user = demoUser;
          return next();
        }
      }
      
      const result = await pool.query(
        'SELECT id, email, role, status FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length > 0 && result.rows[0].status === 'active') {
        req.user = result.rows[0];
      }
    } catch (err) {
      // Token invalid or expired, continue without user
    }
    
    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  generateTokens,
  authenticate,
  authorize,
  optionalAuth,
  JWT_SECRET
};
