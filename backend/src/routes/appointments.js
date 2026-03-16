const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../db/config');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Demo appointments data
let DEMO_APPOINTMENTS = [
  {
    id: 'apt-1',
    patient_id: 'demo-patient-1',
    provider_id: 'provider-1',
    provider_first_name: 'Sarah',
    provider_last_name: 'Johnson',
    provider_specialty: 'General Practice',
    appointment_type: 'in_person',
    status: 'scheduled',
    scheduled_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    duration_minutes: 30,
    reason: 'Annual checkup',
    facility_name: 'MedConnect General Hospital',
    facility_address: { street: '123 Health Ave', city: 'Medical City' }
  },
  {
    id: 'apt-2',
    patient_id: 'demo-patient-1',
    provider_id: 'provider-2',
    provider_first_name: 'Michael',
    provider_last_name: 'Chen',
    provider_specialty: 'Cardiology',
    appointment_type: 'video',
    status: 'confirmed',
    scheduled_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    duration_minutes: 45,
    reason: 'Follow-up consultation',
    facility_name: 'City Medical Center',
    facility_address: { street: '456 Care Blvd', city: 'Medical City' }
  }
];

// Demo providers lookup
const DEMO_PROVIDERS_MAP = {
  'provider-1': { first_name: 'Sarah', last_name: 'Johnson', specialty: 'General Practice', consultation_fee: 75 },
  'provider-2': { first_name: 'Michael', last_name: 'Chen', specialty: 'Cardiology', consultation_fee: 150 },
  'provider-3': { first_name: 'Emily', last_name: 'Rodriguez', specialty: 'Pediatrics', consultation_fee: 85 },
  'provider-4': { first_name: 'James', last_name: 'Wilson', specialty: 'Dermatology', consultation_fee: 120 }
};

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Get user's appointments
router.get('/', asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  // Demo mode
  if (isDemoMode()) {
    let filtered = DEMO_APPOINTMENTS.filter(a => a.patient_id === req.user.id);
    
    if (status) {
      filtered = filtered.filter(a => a.status === status);
    }
    
    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + parseInt(limit));
    
    return res.json({
      appointments: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }

  let query = `
    SELECT a.*, 
           p.first_name as provider_first_name, p.last_name as provider_last_name,
           p.specialty as provider_specialty,
           f.name as facility_name, f.address as facility_address
    FROM appointments a
    LEFT JOIN (
      SELECT u.id, up.first_name, up.last_name, pr.specialty
      FROM users u
      JOIN user_profiles up ON u.id = up.user_id
      JOIN providers pr ON u.id = pr.user_id
    ) p ON a.provider_id = p.id
    LEFT JOIN facilities f ON a.facility_id = f.id
    WHERE a.patient_id = $1
  `;

  const params = [req.user.id];
  let paramIndex = 2;

  if (status) {
    query += ` AND a.status = $${paramIndex}`;
    params.push(status);
    paramIndex++;
  }

  query += ` ORDER BY a.scheduled_at DESC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  const countResult = await pool.query(
    'SELECT COUNT(*) FROM appointments WHERE patient_id = $1',
    [req.user.id]
  );

  res.json({
    appointments: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].count)
    }
  });
}));

// Get single appointment
router.get('/:id', asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    const appointment = DEMO_APPOINTMENTS.find(
      a => a.id === req.params.id && a.patient_id === req.user.id
    );
    
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    return res.json({ appointment });
  }

  const result = await pool.query(
    `SELECT a.*,
            p.first_name as provider_first_name, p.last_name as provider_last_name,
            p.specialty as provider_specialty, p.consultation_fee,
            f.name as facility_name, f.address as facility_address, f.phone as facility_phone
     FROM appointments a
     LEFT JOIN (
       SELECT u.id, up.first_name, up.last_name, pr.specialty, pr.consultation_fee
       FROM users u
       JOIN user_profiles up ON u.id = up.user_id
       JOIN providers pr ON u.id = pr.user_id
     ) p ON a.provider_id = p.id
     LEFT JOIN facilities f ON a.facility_id = f.id
     WHERE a.id = $1 AND (a.patient_id = $2 OR a.provider_id = $2)`,
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  res.json({ appointment: result.rows[0] });
}));

// Book appointment
router.post('/', asyncHandler(async (req, res) => {
  const { providerId, facilityId, appointmentType, scheduledAt, duration = 30, reason } = req.body;

  if (!providerId || !scheduledAt) {
    return res.status(400).json({ error: 'Provider and scheduled time are required' });
  }

  // Demo mode - create appointment in demo storage
  if (isDemoMode()) {
    const provider = DEMO_PROVIDERS_MAP[providerId];
    
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    
    const newAppointment = {
      id: `apt-${uuidv4()}`,
      patient_id: req.user.id,
      provider_id: providerId,
      provider_first_name: provider.first_name,
      provider_last_name: provider.last_name,
      provider_specialty: provider.specialty,
      appointment_type: appointmentType || 'in_person',
      status: 'scheduled',
      scheduled_at: scheduledAt,
      duration_minutes: duration,
      reason: reason || '',
      facility_name: 'MedConnect General Hospital',
      facility_address: { street: '123 Health Ave', city: 'Medical City' }
    };
    
    DEMO_APPOINTMENTS.push(newAppointment);
    
    return res.status(201).json({
      message: 'Appointment booked successfully',
      appointment: newAppointment
    });
  }

  // Check provider exists and is available
  const providerResult = await pool.query(
    `SELECT u.id, p.availability_status, p.consultation_fee
     FROM users u
     JOIN providers p ON u.id = p.user_id
     WHERE u.id = $1 AND u.status = 'active'`,
    [providerId]
  );

  if (providerResult.rows.length === 0) {
    return res.status(404).json({ error: 'Provider not found' });
  }

  if (providerResult.rows[0].availability_status === 'offline') {
    return res.status(400).json({ error: 'Provider is currently offline' });
  }

  // Check for conflicting appointments
  const scheduledDate = new Date(scheduledAt);
  const endTime = new Date(scheduledDate.getTime() + duration * 60000);

  const conflictResult = await pool.query(
    `SELECT id FROM appointments
     WHERE provider_id = $1
       AND status NOT IN ('cancelled', 'completed')
       AND scheduled_at < $2
       AND (scheduled_at + (duration_minutes || ' minutes')::interval) > $3`,
    [providerId, endTime, scheduledDate]
  );

  if (conflictResult.rows.length > 0) {
    return res.status(409).json({ error: 'Time slot is not available' });
  }

  // Generate QR code
  const qrCode = uuidv4();

  const result = await pool.query(
    `INSERT INTO appointments (
      patient_id, provider_id, facility_id, appointment_type,
      scheduled_at, duration_minutes, reason, qr_code, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled')
    RETURNING *`,
    [req.user.id, providerId, facilityId, appointmentType || 'in_person',
     scheduledDate, duration, reason, qrCode]
  );

  res.status(201).json({
    appointment: result.rows[0],
    message: 'Appointment booked successfully'
  });
}));

// Update appointment
router.put('/:id', asyncHandler(async (req, res) => {
  const { scheduledAt, duration, reason, notes } = req.body;

  const result = await pool.query(
    `UPDATE appointments 
     SET scheduled_at = COALESCE($1, scheduled_at),
         duration_minutes = COALESCE($2, duration_minutes),
         reason = COALESCE($3, reason),
         notes = COALESCE($4, notes),
         updated_at = NOW()
     WHERE id = $5 AND patient_id = $6
     RETURNING *`,
    [scheduledAt, duration, reason, notes, req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  res.json({ appointment: result.rows[0] });
}));

// Cancel appointment
router.post('/:id/cancel', asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const result = await pool.query(
    `UPDATE appointments 
     SET status = 'cancelled', notes = COALESCE($1, notes), updated_at = NOW()
     WHERE id = $2 AND patient_id = $3 AND status IN ('scheduled', 'confirmed')
     RETURNING *`,
    [reason, req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ 
      error: 'Appointment not found or cannot be cancelled' 
    });
  }

  res.json({ 
    message: 'Appointment cancelled successfully',
    appointment: result.rows[0]
  });
}));

// Reschedule appointment
router.post('/:id/reschedule', asyncHandler(async (req, res) => {
  const { newScheduledAt } = req.body;

  if (!newScheduledAt) {
    return res.status(400).json({ error: 'New scheduled time is required' });
  }

  const newDate = new Date(newScheduledAt);

  // Check the appointment exists and can be rescheduled
  const appointmentResult = await pool.query(
    `SELECT * FROM appointments 
     WHERE id = $1 AND patient_id = $2 AND status IN ('scheduled', 'confirmed')`,
    [req.params.id, req.user.id]
  );

  if (appointmentResult.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found or cannot be rescheduled' });
  }

  // Check new slot availability
  const conflictResult = await pool.query(
    `SELECT id FROM appointments
     WHERE provider_id = $1
       AND id != $2
       AND status NOT IN ('cancelled', 'completed')
       AND scheduled_at < $3
       AND (scheduled_at + (duration_minutes || ' minutes')::interval) > $4`,
    [appointmentResult.rows[0].provider_id, req.params.id, 
     new Date(newDate.getTime() + appointmentResult.rows[0].duration_minutes * 60000),
     newDate]
  );

  if (conflictResult.rows.length > 0) {
    return res.status(409).json({ error: 'New time slot is not available' });
  }

  const result = await pool.query(
    `UPDATE appointments 
     SET scheduled_at = $1, status = 'scheduled', updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [newDate, req.params.id]
  );

  res.json({
    message: 'Appointment rescheduled successfully',
    appointment: result.rows[0]
  });
}));

// Get appointment QR code
router.get('/:id/qr', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT qr_code FROM appointments 
     WHERE id = $1 AND (patient_id = $2 OR provider_id = $2)`,
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  res.json({ qrCode: result.rows[0].qr_code });
}));

// Check in to appointment
router.post('/:id/check-in', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `UPDATE appointments 
     SET check_in_time = NOW(), status = 'confirmed', updated_at = NOW()
     WHERE id = $1 AND patient_id = $2 AND status = 'scheduled'
     RETURNING *`,
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ 
      error: 'Appointment not found or already checked in' 
    });
  }

  res.json({
    message: 'Checked in successfully',
    appointment: result.rows[0]
  });
}));

// Get available slots
router.get('/available-slots', asyncHandler(async (req, res) => {
  const { providerId, date } = req.query;

  if (!providerId || !date) {
    return res.status(400).json({ error: 'Provider ID and date are required' });
  }

  // This would typically call the provider's availability endpoint
  // For now, return a simple response
  res.json({
    providerId,
    date,
    slots: [] // Would be populated by calling provider service
  });
}));

module.exports = router;
