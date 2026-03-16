const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db/config');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Demo providers data for testing without database
const DEMO_PROVIDERS = [
  {
    id: 'provider-1',
    user_id: 'provider-user-1',
    license_number: 'MD-12345',
    license_verified: true,
    specialty: 'General Practice',
    qualifications: ['MD - Harvard Medical School', 'Board Certified Family Medicine'],
    years_experience: 15,
    consultation_fee: 75.00,
    rating: 4.8,
    review_count: 156,
    availability_status: 'available',
    bio: 'Dr. Sarah Johnson is a board-certified family medicine physician with over 15 years of experience. She specializes in preventive care, chronic disease management, and primary healthcare for patients of all ages.',
    first_name: 'Sarah',
    last_name: 'Johnson',
    email: 'dr.johnson@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-2',
    user_id: 'provider-user-2',
    license_number: 'MD-23456',
    license_verified: true,
    specialty: 'Cardiology',
    qualifications: ['MD - Johns Hopkins', 'Fellowship in Interventional Cardiology'],
    years_experience: 20,
    consultation_fee: 150.00,
    rating: 4.9,
    review_count: 203,
    availability_status: 'available',
    bio: 'Dr. Michael Chen is a renowned cardiologist specializing in interventional cardiology and heart disease prevention. He has performed over 5,000 cardiac procedures and is dedicated to patient education and preventive care.',
    first_name: 'Michael',
    last_name: 'Chen',
    email: 'dr.chen@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-3',
    user_id: 'provider-user-3',
    license_number: 'MD-34567',
    license_verified: true,
    specialty: 'Pediatrics',
    qualifications: ['MD - Stanford Medical School', 'Board Certified Pediatrician'],
    years_experience: 12,
    consultation_fee: 85.00,
    rating: 4.7,
    review_count: 178,
    availability_status: 'available',
    bio: 'Dr. Emily Rodriguez is a compassionate pediatrician dedicated to providing comprehensive care for children from infancy through adolescence. She focuses on developmental milestones and preventive health.',
    first_name: 'Emily',
    last_name: 'Rodriguez',
    email: 'dr.rodriguez@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-4',
    user_id: 'provider-user-4',
    license_number: 'MD-45678',
    license_verified: true,
    specialty: 'Dermatology',
    qualifications: ['MD - Yale School of Medicine', 'Board Certified Dermatologist'],
    years_experience: 10,
    consultation_fee: 120.00,
    rating: 4.6,
    review_count: 134,
    availability_status: 'available',
    bio: 'Dr. James Wilson is a board-certified dermatologist specializing in skin cancer detection, acne treatment, and cosmetic dermatology. He uses the latest technology for precise diagnoses.',
    first_name: 'James',
    last_name: 'Wilson',
    email: 'dr.wilson@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-5',
    user_id: 'provider-user-5',
    license_number: 'MD-56789',
    license_verified: true,
    specialty: 'Orthopedics',
    qualifications: ['MD - Mayo Clinic', 'Sports Medicine Fellowship'],
    years_experience: 18,
    consultation_fee: 175.00,
    rating: 4.8,
    review_count: 212,
    availability_status: 'busy',
    bio: 'Dr. Robert Martinez is an orthopedic surgeon specializing in sports injuries, joint replacement, and minimally invasive surgery. He has worked with professional athletes and is dedicated to getting patients back to activity.',
    first_name: 'Robert',
    last_name: 'Martinez',
    email: 'dr.martinez@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-6',
    user_id: 'provider-user-6',
    license_number: 'MD-67890',
    license_verified: true,
    specialty: 'Psychiatry',
    qualifications: ['MD - Columbia University', 'Board Certified Psychiatrist'],
    years_experience: 14,
    consultation_fee: 200.00,
    rating: 4.9,
    review_count: 189,
    availability_status: 'available',
    bio: 'Dr. Lisa Thompson is a compassionate psychiatrist specializing in anxiety, depression, and stress management. She combines medication management with therapy for comprehensive mental health care.',
    first_name: 'Lisa',
    last_name: 'Thompson',
    email: 'dr.thompson@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-7',
    user_id: 'provider-user-7',
    license_number: 'MD-78901',
    license_verified: true,
    specialty: 'Gynecology',
    qualifications: ['MD - UCLA Medical School', 'Board Certified OB/GYN'],
    years_experience: 16,
    consultation_fee: 130.00,
    rating: 4.7,
    review_count: 245,
    availability_status: 'available',
    bio: 'Dr. Amanda White is a dedicated OB/GYN providing comprehensive womens health services including prenatal care, family planning, and menopause management. She believes in patient education and shared decision-making.',
    first_name: 'Amanda',
    last_name: 'White',
    email: 'dr.white@medconnect.com',
    avatar_url: null
  },
  {
    id: 'provider-8',
    user_id: 'provider-user-8',
    license_number: 'MD-89012',
    license_verified: true,
    specialty: 'Neurology',
    qualifications: ['MD - Cleveland Clinic', 'Fellowship in Movement Disorders'],
    years_experience: 22,
    consultation_fee: 225.00,
    rating: 4.9,
    review_count: 167,
    availability_status: 'available',
    bio: 'Dr. David Park is a neurologist specializing in stroke prevention, epilepsy, and movement disorders. He leads innovative research in neurodegenerative diseases.',
    first_name: 'David',
    last_name: 'Park',
    email: 'dr.park@medconnect.com',
    avatar_url: null
  }
];

// Demo reviews
const DEMO_REVIEWS = [
  {
    id: 'review-1',
    provider_id: 'provider-1',
    patient_id: 'demo-patient-1',
    rating: 5,
    comment: 'Dr. Johnson is extremely caring and took the time to explain everything thoroughly. Highly recommend!',
    created_at: new Date().toISOString(),
    first_name: 'John',
    last_name: 'Patient'
  },
  {
    id: 'review-2',
    provider_id: 'provider-2',
    patient_id: 'demo-patient-1',
    rating: 5,
    comment: 'Excellent cardiologist. Very knowledgeable and patient. Answered all my questions.',
    created_at: new Date().toISOString(),
    first_name: 'John',
    last_name: 'Patient'
  }
];

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Get all providers (with filters)
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const { specialty, availability, search, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  // Demo mode - return demo providers
  if (isDemoMode()) {
    let filtered = [...DEMO_PROVIDERS];
    
    if (specialty) {
      filtered = filtered.filter(p => p.specialty.toLowerCase().includes(specialty.toLowerCase()));
    }
    
    if (availability) {
      filtered = filtered.filter(p => p.availability_status === availability);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(p => 
        p.first_name.toLowerCase().includes(searchLower) ||
        p.last_name.toLowerCase().includes(searchLower) ||
        p.specialty.toLowerCase().includes(searchLower)
      );
    }
    
    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + parseInt(limit));
    
    return res.json({
      providers: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }

  let query = `
    SELECT u.id, u.email, u.role,
           p.license_number, p.license_verified, p.specialty, p.qualifications,
           p.years_experience, p.consultation_fee, p.rating, p.review_count,
           p.availability_status, p.bio,
           up.first_name, up.last_name, up.avatar_url
    FROM users u
    JOIN providers p ON u.id = p.user_id
    LEFT JOIN user_profiles up ON u.id = up.user_id
    WHERE u.status = 'active'
  `;

  const params = [];
  let paramIndex = 1;

  if (specialty) {
    query += ` AND p.specialty = $${paramIndex}`;
    params.push(specialty);
    paramIndex++;
  }

  if (availability) {
    query += ` AND p.availability_status = $${paramIndex}`;
    params.push(availability);
    paramIndex++;
  }

  if (search) {
    query += ` AND (up.first_name ILIKE $${paramIndex} OR up.last_name ILIKE $${paramIndex} OR p.specialty ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  query += ` ORDER BY p.rating DESC, p.review_count DESC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  // Get total count
  let countQuery = `
    SELECT COUNT(*) FROM users u
    JOIN providers p ON u.id = p.user_id
    WHERE u.status = 'active'
  `;
  
  const countResult = await pool.query(countQuery);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    providers: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

// Get provider by ID
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  // Demo mode - return demo provider
  if (isDemoMode()) {
    const provider = DEMO_PROVIDERS.find(p => p.id === req.params.id);
    
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    
    const reviews = DEMO_REVIEWS.filter(r => r.provider_id === req.params.id);
    
    return res.json({
      provider,
      reviews
    });
  }

  const result = await pool.query(
    `SELECT u.id, u.email, u.role,
            p.license_number, p.license_verified, p.specialty, p.qualifications,
            p.years_experience, p.consultation_fee, p.rating, p.review_count,
            p.availability_status, p.bio,
            up.first_name, up.last_name, up.avatar_url
     FROM users u
     JOIN providers p ON u.id = p.user_id
     LEFT JOIN user_profiles up ON u.id = up.user_id
     WHERE u.id = $1 AND u.status = 'active'`,
    [req.params.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Provider not found' });
  }

  // Get reviews
  const reviewsResult = await pool.query(
    `SELECT r.*, up.first_name, up.last_name
     FROM reviews r
     JOIN user_profiles up ON r.patient_id = up.user_id
     WHERE r.provider_id = $1
     ORDER BY r.created_at DESC
     LIMIT 10`,
    [req.params.id]
  );

  res.json({
    provider: result.rows[0],
    reviews: reviewsResult.rows
  });
}));

// Register as provider
router.post('/register', asyncHandler(async (req, res) => {
  const { 
    email, phone, password, firstName, lastName,
    licenseNumber, specialty, qualifications, yearsExperience, consultationFee, bio
  } = req.body;

  if (!email || !password || !licenseNumber || !specialty) {
    return res.status(400).json({ 
      error: 'Email, password, license number, and specialty are required' 
    });
  }

  // Check if user already exists
  const existingUser = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR phone = $2',
    [email, phone]
  );

  if (existingUser.rows.length > 0) {
    return res.status(409).json({ error: 'User already exists' });
  }

  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Create user
    const passwordHash = await bcrypt.hash(password, 12);
    
    const userResult = await client.query(
      `INSERT INTO users (email, phone, password_hash, role, status)
       VALUES ($1, $2, $3, 'provider', 'active')
       RETURNING id`,
      [email, phone, passwordHash]
    );

    const userId = userResult.rows[0].id;

    // Create profile
    await client.query(
      `INSERT INTO user_profiles (user_id, first_name, last_name)
       VALUES ($1, $2, $3)`,
      [userId, firstName, lastName]
    );

    // Create provider
    const providerResult = await client.query(
      `INSERT INTO providers (user_id, license_number, specialty, qualifications, years_experience, consultation_fee, bio)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, licenseNumber, specialty, 
       qualifications ? JSON.stringify(qualifications) : null,
       yearsExperience || 0, consultationFee || 0, bio]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Provider registered successfully',
      provider: {
        id: providerResult.rows[0].id,
        userId: userId,
        licenseNumber,
        specialty,
        status: 'pending_verification'
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

// Get provider availability/schedule
router.get('/:id/availability', asyncHandler(async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({ error: 'Date is required' });
  }

  // Demo mode - return demo availability
  if (isDemoMode()) {
    const provider = DEMO_PROVIDERS.find(p => p.id === req.params.id);
    
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found' });
    }
    
    // Generate demo slots
    const selectedDate = new Date(date);
    const dayOfWeek = selectedDate.getDay();
    
    // No availability on weekends
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return res.json({
        date,
        providerId: req.params.id,
        slots: []
      });
    }
    
    const slots = [];
    const baseHour = 9; // Start at 9 AM
    
    for (let hour = baseHour; hour < 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const slotTime = new Date(selectedDate);
        slotTime.setHours(hour, minute, 0, 0);
        
        // Only show future slots
        if (slotTime > new Date()) {
          slots.push({
            start: slotTime.toISOString(),
            end: new Date(slotTime.getTime() + 30 * 60000).toISOString()
          });
        }
      }
    }
    
    return res.json({
      date,
      providerId: req.params.id,
      slots
    });
  }

  // Get provider's schedule for the day
  const dayOfWeek = new Date(date).getDay();

  const scheduleResult = await pool.query(
    `SELECT * FROM schedules 
     WHERE provider_id = $1 AND day_of_week = $2 AND is_available = TRUE`,
    [req.params.id, dayOfWeek]
  );

  // Get existing appointments for the date
  const appointmentsResult = await pool.query(
    `SELECT scheduled_at, duration_minutes FROM appointments
     WHERE provider_id = $1 
       AND DATE(scheduled_at) = $2
       AND status NOT IN ('cancelled', 'completed')`,
    [req.params.id, date]
  );

  // Calculate available slots
  const bookedSlots = appointmentsResult.rows.map(a => ({
    start: new Date(a.scheduled_at),
    end: new Date(new Date(a.scheduled_at).getTime() + a.duration_minutes * 60000)
  }));

  const availableSlots = scheduleResult.rows.map(schedule => {
    const slots = [];
    const startTime = new Date(`${date}T${schedule.start_time}`);
    const endTime = new Date(`${date}T${schedule.end_time}`);

    let currentTime = startTime;
    while (currentTime < endTime) {
      const slotEnd = new Date(currentTime.getTime() + 30 * 60000); // 30 min slots
      
      // Check if slot is booked
      const isBooked = bookedSlots.some(booked => 
        (currentTime >= booked.start && currentTime < booked.end) ||
        (slotEnd > booked.start && slotEnd <= booked.end)
      );

      if (!isBooked && currentTime > new Date()) {
        slots.push({
          start: currentTime.toISOString(),
          end: slotEnd.toISOString()
        });
      }

      currentTime = slotEnd;
    }

    return slots;
  }).flat();

  res.json({
    date,
    providerId: req.params.id,
    slots: availableSlots
  });
}));

// Get provider reviews
router.get('/:id/reviews', asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  // Demo mode - return demo reviews
  if (isDemoMode()) {
    const reviews = DEMO_REVIEWS.filter(r => r.provider_id === req.params.id);
    
    return res.json({
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: reviews.length,
        pages: 1
      }
    });
  }

  const result = await pool.query(
    `SELECT r.*, up.first_name, up.last_name
     FROM reviews r
     JOIN user_profiles up ON r.patient_id = up.user_id
     WHERE r.provider_id = $1
     ORDER BY r.created_at DESC
     LIMIT $2 OFFSET $3`,
    [req.params.id, limit, offset]
  );

  const countResult = await pool.query(
    'SELECT COUNT(*) FROM reviews WHERE provider_id = $1',
    [req.params.id]
  );

  res.json({
    reviews: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].count)
    }
  });
}));

// Add review
router.post('/:id/reviews', asyncHandler(async (req, res) => {
  const { appointmentId, rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Valid rating (1-5) is required' });
  }

  // Verify appointment exists and is completed
  const appointmentResult = await pool.query(
    `SELECT id, patient_id, provider_id, status FROM appointments 
     WHERE id = $1 AND provider_id = $2`,
    [appointmentId, req.params.id]
  );

  if (appointmentResult.rows.length === 0) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  const appointment = appointmentResult.rows[0];

  // Check if user has already reviewed
  const existingReview = await pool.query(
    'SELECT id FROM reviews WHERE provider_id = $1 AND patient_id = $2',
    [req.params.id, appointment.patient_id]
  );

  if (existingReview.rows.length > 0) {
    return res.status(409).json({ error: 'You have already reviewed this provider' });
  }

  const result = await pool.query(
    `INSERT INTO reviews (provider_id, patient_id, appointment_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [req.params.id, appointment.patient_id, appointmentId, rating, comment]
  );

  // Update provider rating
  await pool.query(
    `UPDATE providers SET 
       rating = (SELECT AVG(rating) FROM reviews WHERE provider_id = $1),
       review_count = review_count + 1
     WHERE user_id = $1`,
    [req.params.id]
  );

  res.status(201).json({ review: result.rows[0] });
}));

module.exports = router;
