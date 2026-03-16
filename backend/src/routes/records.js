const express = require('express');
const { pool } = require('../db/config');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Demo medical records
const DEMO_RECORDS = [
  {
    id: 'record-1',
    patient_id: 'demo-patient-1',
    record_type: 'lab_result',
    title: 'Complete Blood Count (CBC)',
    description: 'Routine blood work results showing normal ranges',
    document_url: null,
    document_type: 'pdf',
    created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'record-2',
    patient_id: 'demo-patient-1',
    record_type: 'vaccination',
    title: 'COVID-19 Vaccination',
    description: 'Pfizer-BioNTech vaccine, Dose 2 completed',
    document_url: null,
    document_type: 'pdf',
    metadata: { date: '2024-01-15', batch: 'FL1234' },
    created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'record-3',
    patient_id: 'demo-patient-1',
    record_type: 'prescription',
    title: 'Lisinopril 10mg',
    description: 'Take once daily for blood pressure management',
    document_url: null,
    document_type: 'pdf',
    created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'record-4',
    patient_id: 'demo-patient-1',
    record_type: 'allergy',
    title: 'Penicillin Allergy',
    description: 'Moderate reaction - skin rash',
    metadata: { severity: 'moderate', reaction: 'skin rash' },
    created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Demo record types
const DEMO_RECORD_TYPES = [
  { id: 'lab_result', name: 'Lab Results' },
  { id: 'prescription', name: 'Prescriptions' },
  { id: 'vaccination', name: 'Vaccinations' },
  { id: 'allergy', name: 'Allergies' },
  { id: 'imaging', name: 'Imaging/Radiology' },
  { id: 'surgery', name: 'Surgical Records' },
  { id: 'general', name: 'General Records' }
];

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Get all medical records
router.get('/', asyncHandler(async (req, res) => {
  const { type, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  // Demo mode
  if (isDemoMode()) {
    let filtered = DEMO_RECORDS.filter(r => r.patient_id === req.user.id);
    
    if (type) {
      filtered = filtered.filter(r => r.record_type === type);
    }
    
    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + parseInt(limit));
    
    return res.json({ 
      records: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }

  let query = `
    SELECT * FROM medical_records 
    WHERE patient_id = $1
  `;

  const params = [req.user.id];
  let paramIndex = 2;

  if (type) {
    query += ` AND record_type = $${paramIndex}`;
    params.push(type);
    paramIndex++;
  }

  query += ` ORDER BY created_at DESC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  res.json({ records: result.rows });
}));

// Get single record
router.get('/:id', asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    const record = DEMO_RECORDS.find(
      r => r.id === req.params.id && r.patient_id === req.user.id
    );
    
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    return res.json({ record });
  }

  const result = await pool.query(
    'SELECT * FROM medical_records WHERE id = $1 AND patient_id = $2',
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Record not found' });
  }

  res.json({ record: result.rows[0] });
}));

// Add medical record
router.post('/', asyncHandler(async (req, res) => {
  const { recordType, title, description, documentUrl, documentType, metadata } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const result = await pool.query(
    `INSERT INTO medical_records (
      patient_id, record_type, title, description, 
      document_url, document_type, metadata
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [req.user.id, recordType || 'general', title, description, 
     documentUrl, documentType, metadata ? JSON.stringify(metadata) : null]
  );

  res.status(201).json({ record: result.rows[0] });
}));

// Delete record
router.delete('/:id', asyncHandler(async (req, res) => {
  const result = await pool.query(
    'DELETE FROM medical_records WHERE id = $1 AND patient_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Record not found' });
  }

  res.json({ message: 'Record deleted successfully' });
}));

// Get record types
router.get('/types', asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    return res.json({ types: DEMO_RECORD_TYPES });
  }

  res.json({
    types: [
      { id: 'lab_result', name: 'Lab Results' },
      { id: 'prescription', name: 'Prescriptions' },
      { id: 'vaccination', name: 'Vaccinations' },
      { id: 'allergy', name: 'Allergies' },
      { id: 'imaging', name: 'Imaging/Radiology' },
      { id: 'surgery', name: 'Surgical Records' },
      { id: 'general', name: 'General Records' }
    ]
  });
}));

// Export records
router.get('/export', asyncHandler(async (req, res) => {
  const { format = 'json' } = req.query;

  const result = await pool.query(
    'SELECT * FROM medical_records WHERE patient_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  );

  if (format === 'pdf') {
    // In production, generate PDF
    return res.json({ 
      message: 'PDF export would be generated',
      records: result.rows 
    });
  }

  res.json({ records: result.rows });
}));

// Import records
router.post('/import', asyncHandler(async (req, res) => {
  const { records } = req.body;

  if (!records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Records array is required' });
  }

  const imported = [];

  for (const record of records) {
    const result = await pool.query(
      `INSERT INTO medical_records (
        patient_id, record_type, title, description, metadata
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [req.user.id, record.recordType, record.title, record.description, 
       record.metadata ? JSON.stringify(record.metadata) : null]
    );
    imported.push(result.rows[0]);
  }

  res.status(201).json({
    message: 'Records imported successfully',
    imported: imported.length
  });
}));

// Get lab results
router.get('/lab-results', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT * FROM medical_records 
     WHERE patient_id = $1 AND record_type = 'lab_result'
     ORDER BY created_at DESC`,
    [req.user.id]
  );

  res.json({ labResults: result.rows });
}));

// Get vaccinations
router.get('/vaccinations', asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT * FROM medical_records 
     WHERE patient_id = $1 AND record_type = 'vaccination'
     ORDER BY created_at DESC`,
    [req.user.id]
  );

  res.json({ vaccinations: result.rows });
}));

module.exports = router;
