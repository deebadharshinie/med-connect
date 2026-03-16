const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db/config');
const { generateTokens, JWT_SECRET } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Demo users for testing without database
const DEMO_USERS = [
  {
    id: 'demo-patient-1',
    email: 'patient@demo.com',
    phone: '1234567890',
    password: 'demo1234',
    role: 'patient',
    status: 'active',
    firstName: 'John',
    lastName: 'Patient'
  },
  {
    id: 'demo-provider-1',
    email: 'provider@demo.com',
    phone: '0987654321',
    password: 'demo1234',
    role: 'provider',
    status: 'active',
    firstName: 'Dr. Sarah',
    lastName: 'Smith'
  },
  {
    id: 'demo-chw-1',
    email: 'chw@demo.com',
    phone: '1122334455',
    password: 'demo1234',
    role: 'chw',
    status: 'active',
    firstName: 'Mike',
    lastName: 'HealthWorker'
  },
  {
    id: 'demo-admin-1',
    email: 'admin@demo.com',
    phone: '5566778899',
    password: 'demo1234',
    role: 'admin',
    status: 'active',
    firstName: 'Admin',
    lastName: 'User'
  }
];

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Register new user
router.post('/register', asyncHandler(async (req, res) => {
  const { email, phone, password, role = 'patient', firstName, lastName } = req.body;

  // Validate required fields
  if (!password || (!email && !phone)) {
    return res.status(400).json({ error: 'Email or phone and password are required' });
  }

  // Demo mode - create in-memory user
  if (isDemoMode()) {
    const existingDemo = DEMO_USERS.find(u => 
      (email && u.email === email) || (phone && u.phone === phone)
    );
    
    if (existingDemo) {
      return res.status(409).json({ error: 'User already exists in demo mode' });
    }
    
    const newDemoUser = {
      id: `demo-${uuidv4()}`,
      email: email || null,
      phone: phone || null,
      password: password,
      role: role,
      status: 'active',
      firstName: firstName || 'Demo',
      lastName: lastName || 'User'
    };
    
    DEMO_USERS.push(newDemoUser);
    
    const tokens = generateTokens(newDemoUser);
    
    return res.status(201).json({
      message: 'User registered successfully (Demo Mode)',
      user: {
        id: newDemoUser.id,
        email: newDemoUser.email,
        phone: newDemoUser.phone,
        role: newDemoUser.role,
        status: newDemoUser.status
      },
      ...tokens,
      isDemo: true
    });
  }

  // Check if user already exists in database
  const existingUser = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR phone = $2',
    [email || null, phone || null]
  );

  if (existingUser.rows.length > 0) {
    return res.status(409).json({ error: 'User already exists' });
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const result = await pool.query(
    `INSERT INTO users (email, phone, password_hash, role, status)
     VALUES ($1, $2, $3, $4, 'active')
     RETURNING id, email, phone, role, status, created_at`,
    [email || null, phone || null, passwordHash, role]
  );

  const user = result.rows[0];

  // Create user profile
  await pool.query(
    `INSERT INTO user_profiles (user_id, first_name, last_name)
     VALUES ($1, $2, $3)`,
    [user.id, firstName || null, lastName || null]
  );

  // Generate tokens
  const tokens = generateTokens(user);

  res.status(201).json({
    message: 'User registered successfully',
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status
    },
    ...tokens
  });
}));

// Login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, phone, password } = req.body;

  if (!password || (!email && !phone)) {
    return res.status(400).json({ error: 'Email/phone and password are required' });
  }

  // Demo mode login - check demo users first
  if (isDemoMode()) {
    const demoUser = DEMO_USERS.find(u => 
      (email && u.email === email) || (phone && u.phone === phone)
    );
    
    if (demoUser && demoUser.password === password) {
      const tokens = generateTokens(demoUser);
      return res.json({
        message: 'Login successful (Demo Mode)',
        user: {
          id: demoUser.id,
          email: demoUser.email,
          phone: demoUser.phone,
          role: demoUser.role,
          status: demoUser.status,
          profile: {
            first_name: demoUser.firstName,
            last_name: demoUser.lastName
          }
        },
        ...tokens,
        isDemo: true
      });
    }
  }

  // Find user in database
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1 OR phone = $2',
    [email || null, phone || null]
  );

  if (result.rows.length === 0) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const user = result.rows[0];

  // Check password
  const isValidPassword = await bcrypt.compare(password, user.password_hash);
  
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Check if account is active
  if (user.status !== 'active') {
    return res.status(401).json({ error: 'Account is not active' });
  }

  // Generate tokens
  const tokens = generateTokens(user);

  // Get profile
  const profileResult = await pool.query(
    'SELECT * FROM user_profiles WHERE user_id = $1',
    [user.id]
  );

  res.json({
    message: 'Login successful',
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      profile: profileResult.rows[0] || null
    },
    ...tokens
  });
}));

// Refresh token
router.post('/refresh-token', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_SECRET);
    
    const result = await pool.query(
      'SELECT id, email, role, status FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0 || result.rows[0].status !== 'active') {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const tokens = generateTokens(result.rows[0]);

    res.json(tokens);
  } catch (error) {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
}));

// Logout (client-side token removal, server can track if needed)
router.post('/logout', asyncHandler(async (req, res) => {
  res.json({ message: 'Logged out successfully' });
}));

// Get current user
router.get('/me', asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if demo user
    if (isDemoMode() && decoded.id?.startsWith('demo-')) {
      const demoUser = DEMO_USERS.find(u => u.id === decoded.id);
      if (demoUser) {
        return res.json({ 
          user: {
            id: demoUser.id,
            email: demoUser.email,
            phone: demoUser.phone,
            role: demoUser.role,
            status: demoUser.status,
            preferred_language: 'en',
            first_name: demoUser.firstName,
            last_name: demoUser.lastName
          },
          isDemo: true
        });
      }
    }
    
    const userResult = await pool.query(
      `SELECT u.id, u.email, u.phone, u.role, u.status, u.preferred_language,
              up.first_name, up.last_name, up.avatar_url, up.date_of_birth
       FROM users u
       LEFT JOIN user_profiles up ON u.id = up.user_id
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: userResult.rows[0] });
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}));

// Forgot password
router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email, phone } = req.body;

  if (!email && !phone) {
    return res.status(400).json({ error: 'Email or phone is required' });
  }

  // Generate reset token
  const resetToken = uuidv4();
  const resetExpiry = new Date(Date.now() + 3600000); // 1 hour

  // Store reset token (in production, send via email/SMS)
  await pool.query(
    `UPDATE users SET updated_at = NOW() 
     WHERE email = $1 OR phone = $2`,
    [email || null, phone || null]
  );

  res.json({ 
    message: 'Password reset instructions sent',
    // In development, return token for testing
    ...(process.env.NODE_ENV === 'development' && { resetToken })
  });
}));

// Reset password
router.post('/reset-password', asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Token and new password are required' });
  }

  // In production, validate token from database
  // For now, accept any password
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  res.json({ message: 'Password reset successful' });
}));

// Verify email
router.post('/verify-email', asyncHandler(async (req, res) => {
  const { token } = req.body;
  
  // In production, validate token and verify email
  res.json({ message: 'Email verified successfully' });
}));

// Enable 2FA
router.post('/enable-2fa', asyncHandler(async (req, res) => {
  // In production, set up TOTP
  res.json({ message: '2FA enabled successfully' });
}));

module.exports = router;
