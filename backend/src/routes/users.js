const express = require('express');
const { pool } = require('../db/config');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Demo profile data
const DEMO_PROFILES = {
  'demo-patient-1': {
    id: 'demo-patient-1',
    email: 'patient@demo.com',
    phone: '1234567890',
    role: 'patient',
    status: 'active',
    preferred_language: 'en',
    email_verified: true,
    phone_verified: true,
    first_name: 'John',
    last_name: 'Patient',
    date_of_birth: '1990-05-15',
    gender: 'male',
    blood_type: 'O+',
    address: { street: '123 Main St', city: 'Medical City', state: 'CA', zip: '90210' },
    emergency_info: { blood_type: 'O+', allergies: ['Penicillin'], conditions: ['None'] }
  }
};

// Demo emergency contacts
const DEMO_EMERGENCY_CONTACTS = [
  {
    id: 'ec-1',
    user_id: 'demo-patient-1',
    name: 'Jane Patient',
    relationship: 'Spouse',
    phone: '9876543210',
    email: 'jane@email.com',
    is_primary: true
  },
  {
    id: 'ec-2',
    user_id: 'demo-patient-1',
    name: 'Bob Patient',
    relationship: 'Father',
    phone: '5551234567',
    email: 'bob@email.com',
    is_primary: false
  }
];

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Get current user profile
router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    const profile = DEMO_PROFILES[req.user.id] || {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      status: req.user.status,
      first_name: 'Demo',
      last_name: 'User'
    };
    return res.json({ profile });
  }

  const result = await pool.query(
    `SELECT u.id, u.email, u.phone, u.role, u.status, u.preferred_language,
            u.email_verified, u.phone_verified,
            up.first_name, up.last_name, up.date_of_birth, up.gender,
            up.blood_type, up.address, up.emergency_info, up.avatar_url
     FROM users u
     LEFT JOIN user_profiles up ON u.id = up.user_id
     WHERE u.id = $1`,
    [req.user.id]
  );

  res.json({ profile: result.rows[0] });
}));

// Update profile
router.put('/profile', authenticate, asyncHandler(async (req, res) => {
  const { 
    firstName, lastName, dateOfBirth, gender, bloodType, 
    address, emergencyInfo, preferredLanguage 
  } = req.body;

  // Update user preferences
  if (preferredLanguage) {
    await pool.query(
      'UPDATE users SET preferred_language = $1, updated_at = NOW() WHERE id = $2',
      [preferredLanguage, req.user.id]
    );
  }

  // Update profile
  await pool.query(
    `INSERT INTO user_profiles (user_id, first_name, last_name, date_of_birth, gender, blood_type, address, emergency_info)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id) DO UPDATE SET
       first_name = COALESCE($2, user_profiles.first_name),
       last_name = COALESCE($3, user_profiles.last_name),
       date_of_birth = COALESCE($4, user_profiles.date_of_birth),
       gender = COALESCE($5, user_profiles.gender),
       blood_type = COALESCE($6, user_profiles.blood_type),
       address = COALESCE($7, user_profiles.address),
       emergency_info = COALESCE($8, user_profiles.emergency_info),
       updated_at = NOW()`,
    [req.user.id, firstName, lastName, dateOfBirth, gender, bloodType, 
     address ? JSON.stringify(address) : null, 
     emergencyInfo ? JSON.stringify(emergencyInfo) : null]
  );

  res.json({ message: 'Profile updated successfully' });
}));

// Get emergency contacts
router.get('/emergency-contacts', authenticate, asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    const contacts = DEMO_EMERGENCY_CONTACTS.filter(c => c.user_id === req.user.id);
    return res.json({ contacts });
  }

  const result = await pool.query(
    'SELECT * FROM emergency_contacts WHERE user_id = $1 ORDER BY is_primary DESC, created_at DESC',
    [req.user.id]
  );

  res.json({ contacts: result.rows });
}));

// Add emergency contact
router.post('/emergency-contacts', authenticate, asyncHandler(async (req, res) => {
  const { name, relationship, phone, email, isPrimary } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and phone are required' });
  }

  // If setting as primary, unset other primaries
  if (isPrimary) {
    await pool.query(
      'UPDATE emergency_contacts SET is_primary = FALSE WHERE user_id = $1',
      [req.user.id]
    );
  }

  const result = await pool.query(
    `INSERT INTO emergency_contacts (user_id, name, relationship, phone, email, is_primary)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [req.user.id, name, relationship, phone, email, isPrimary || false]
  );

  res.status(201).json({ contact: result.rows[0] });
}));

// Update emergency contact
router.put('/emergency-contacts/:id', authenticate, asyncHandler(async (req, res) => {
  const { name, relationship, phone, email, isPrimary } = req.body;

  // If setting as primary, unset other primaries
  if (isPrimary) {
    await pool.query(
      'UPDATE emergency_contacts SET is_primary = FALSE WHERE user_id = $1',
      [req.user.id]
    );
  }

  const result = await pool.query(
    `UPDATE emergency_contacts 
     SET name = COALESCE($1, name), relationship = COALESCE($2, relationship),
         phone = COALESCE($3, phone), email = COALESCE($4, email),
         is_primary = COALESCE($5, is_primary)
     WHERE id = $6 AND user_id = $7
     RETURNING *`,
    [name, relationship, phone, email, isPrimary, req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Contact not found' });
  }

  res.json({ contact: result.rows[0] });
}));

// Delete emergency contact
router.delete('/emergency-contacts/:id', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'DELETE FROM emergency_contacts WHERE id = $1 AND user_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Contact not found' });
  }

  res.json({ message: 'Contact deleted successfully' });
}));

// Get family links
router.get('/family', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT fl.*, 
            u.email, u.phone,
            up.first_name, up.last_name, up.avatar_url
     FROM family_links fl
     JOIN users u ON fl.linked_user_id = u.id
     LEFT JOIN user_profiles up ON u.id = up.user_id
     WHERE fl.user_id = $1`,
    [req.user.id]
  );

  res.json({ family: result.rows });
}));

// Link family member
router.post('/family/link', authenticate, asyncHandler(async (req, res) => {
  const { linkedUserEmail, linkedUserPhone, relationship } = req.body;

  if (!linkedUserEmail && !linkedUserPhone) {
    return res.status(400).json({ error: 'Email or phone is required' });
  }

  // Find linked user
  const userResult = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR phone = $2',
    [linkedUserEmail || null, linkedUserPhone || null]
  );

  if (userResult.rows.length === 0) {
    return res.status(404).json({ error: 'User not found' });
  }

  const linkedUserId = userResult.rows[0].id;

  if (linkedUserId === req.user.id) {
    return res.status(400).json({ error: 'Cannot link to yourself' });
  }

  // Check if already linked
  const existingLink = await pool.query(
    'SELECT id FROM family_links WHERE user_id = $1 AND linked_user_id = $2',
    [req.user.id, linkedUserId]
  );

  if (existingLink.rows.length > 0) {
    return res.status(409).json({ error: 'Already linked' });
  }

  const result = await pool.query(
    `INSERT INTO family_links (user_id, linked_user_id, relationship)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [req.user.id, linkedUserId, relationship]
  );

  res.status(201).json({ link: result.rows[0] });
}));

// Get allergies
router.get('/allergies', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM medical_records WHERE patient_id = $1 AND record_type = 'allergy' ORDER BY created_at DESC",
    [req.user.id]
  );

  res.json({ allergies: result.rows });
}));

// Add allergy
router.post('/allergies', authenticate, asyncHandler(async (req, res) => {
  const { name, severity, reaction, notes } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Allergy name is required' });
  }

  const result = await pool.query(
    `INSERT INTO medical_records (patient_id, record_type, title, description, metadata)
     VALUES ($1, 'allergy', $2, $3, $4)
     RETURNING *`,
    [req.user.id, name, reaction || null, JSON.stringify({ severity, notes })]
  );

  res.status(201).json({ allergy: result.rows[0] });
}));

// Get medical history
router.get('/medical-history', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT * FROM medical_records 
     WHERE patient_id = $1 
     ORDER BY created_at DESC
     LIMIT 50`,
    [req.user.id]
  );

  res.json({ history: result.rows });
}));

module.exports = router;
