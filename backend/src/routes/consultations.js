const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db/config');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Get user's consultations
router.get('/', asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT c.*, 
           p.first_name as provider_first_name, p.last_name as provider_last_name,
           p.specialty as provider_specialty
    FROM consultations c
    LEFT JOIN user_profiles p ON c.provider_id = p.user_id
    WHERE c.patient_id = $1 OR c.provider_id = $1
  `;

  const params = [req.user.id];
  let paramIndex = 2;

  if (status) {
    query += ` AND c.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  query += ` ORDER BY c.created_at DESC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  res.json({ consultations: result.rows });
}));

// Get consultation by ID
router.get('/:id', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT c.*,
            p.first_name as provider_first_name, p.last_name as provider_last_name,
            p.specialty as provider_specialty, p.consultation_fee
     FROM consultations c
     LEFT JOIN user_profiles p ON c.provider_id = p.user_id
     WHERE c.id = $1 AND (c.patient_id = $2 OR c.provider_id = $2)`,
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Consultation not found' });
  }

  res.json({ consultation: result.rows[0] });
}));

// Start consultation (from appointment)
router.post('/start', asyncHandler(async (req, res) => {
  const { appointmentId } = req.body;

  if (!appointmentId) {
    return res.status(400).json({ error: 'Appointment ID is required' });
  }

  // Get appointment
  const appointmentResult = await pool.query(
    `SELECT * FROM appointments WHERE id = $1 
     AND (patient_id = $2 OR provider_id = $2)`,
    [appointmentId, req.user.id]
  );

  if (appointmentResult.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  const appointment = appointmentResult.rows[0];

  if (appointment.status !== 'confirmed' && appointment.status !== 'scheduled') {
    return res.status(400).json({ error: 'Appointment cannot be started' });
  }

  // Generate room ID for video/audio
  const roomId = uuidv4();

  // Create consultation
  const result = await pool.query(
    `INSERT INTO consultations (
      appointment_id, patient_id, provider_id, consultation_type,
      status, start_time, room_id
    ) VALUES ($1, $2, $3, $4, 'in_progress', NOW(), $5)
    RETURNING *`,
    [appointmentId, appointment.patient_id, appointment.provider_id, 
     appointment.appointment_type, roomId]
  );

  // Update appointment status
  await pool.query(
    `UPDATE appointments SET status = 'in_progress', updated_at = NOW()
     WHERE id = $1`,
    [appointmentId]
  );

  res.status(201).json({
    consultation: result.rows[0],
    roomId,
    message: 'Consultation started'
  });
}));

// End consultation
router.post('/:id/end', asyncHandler(async (req, res) => {
  const { diagnosis, notes, followUpRequired, followUpDate, symptoms } = req.body;

  const result = await pool.query(
    `UPDATE consultations 
     SET status = 'completed', 
         end_time = NOW(),
         diagnosis = $1,
         notes = $2,
         follow_up_required = $3,
         follow_up_date = $4,
         symptoms = $5,
         updated_at = NOW()
     WHERE id = $6 AND (patient_id = $7 OR provider_id = $7)
     RETURNING *`,
    [diagnosis, notes, followUpRequired || false, followUpDate, symptoms,
     req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Consultation not found' });
  }

  // Update appointment status
  await pool.query(
    `UPDATE appointments SET status = 'completed', updated_at = NOW()
     WHERE id = $1`,
    [result.rows[0].appointment_id]
  );

  res.json({
    message: 'Consultation ended',
    consultation: result.rows[0]
  });
}));

// Add consultation notes
router.post('/:id/notes', asyncHandler(async (req, res) => {
  const { notes } = req.body;

  const result = await pool.query(
    `UPDATE consultations 
     SET notes = COALESCE(notes, '') || $1, updated_at = NOW()
     WHERE id = $2 AND provider_id = $3
     RETURNING *`,
    ['\n' + notes, req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Consultation not found or not authorized' });
  }

  res.json({ consultation: result.rows[0] });
}));

// Get consultation queue (for providers)
router.get('/queue', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT c.*, a.scheduled_at, a.reason,
            up.first_name, up.last_name
     FROM consultations c
     JOIN appointments a ON c.appointment_id = a.id
     JOIN user_profiles up ON c.patient_id = up.user_id
     WHERE c.provider_id = $1 AND c.status = 'pending'
     ORDER BY a.scheduled_at ASC`,
    [req.user.id]
  );

  res.json({ queue: result.rows });
}));

// Update consultation status
router.put('/:id/status', asyncHandler(async (req, res) => {
  const { status } = req.body;

  const validStatuses = ['pending', 'in_progress', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const result = await pool.query(
    `UPDATE consultations 
     SET status = $1, updated_at = NOW()
     WHERE id = $2 AND (patient_id = $3 OR provider_id = $3)
     RETURNING *`,
    [status, req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Consultation not found' });
  }

  res.json({ consultation: result.rows[0] });
}));

// Get room token for video call
router.get('/room/:id/token', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT room_id FROM consultations 
     WHERE id = $1 AND (patient_id = $2 OR provider_id = $2)`,
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Consultation not found' });
  }

  // In production, generate WebRTC tokens here
  // For now, return basic room info
  res.json({
    roomId: result.rows[0].room_id,
    token: 'mock-token-' + req.params.id,
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' }
    ]
  });
}));

module.exports = router;
