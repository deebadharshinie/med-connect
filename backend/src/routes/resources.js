const express = require('express');
const { pool } = require('../db/config');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Helper function to calculate distance between two coordinates
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Demo healthcare facilities
const DEMO_FACILITIES = [
  {
    id: 'facility-1',
    name: 'MedConnect General Hospital',
    type: 'hospital',
    address: { street: '123 Health Ave', city: 'Medical City', state: 'CA', zip: '90210' },
    coordinates: { lat: 34.0522, lng: -118.2437 },
    phone: '+1-555-0100',
    email: 'info@medconnecthospital.com',
    operating_hours: { monday: '24 hours', tuesday: '24 hours', wednesday: '24 hours', thursday: '24 hours', friday: '24 hours', saturday: '24 hours', sunday: '24 hours' },
    services: ['Emergency Care', 'Surgery', 'ICU', 'Cardiology', 'Oncology', 'Pediatrics'],
    bed_capacity: 500,
    current_availability: { available_beds: 120, icu_available: 15 },
    is_emergency_available: true,
    is_verified: true
  },
  {
    id: 'facility-2',
    name: 'City Medical Center',
    type: 'hospital',
    address: { street: '456 Care Blvd', city: 'Medical City', state: 'CA', zip: '90211' },
    coordinates: { lat: 34.0622, lng: -118.2537 },
    phone: '+1-555-0101',
    email: 'contact@citymedical.com',
    operating_hours: { monday: '24 hours', tuesday: '24 hours', wednesday: '24 hours', thursday: '24 hours', friday: '24 hours', saturday: '24 hours', sunday: '24 hours' },
    services: ['Emergency Care', 'Trauma Center', 'Neurology', 'Orthopedics', 'Radiology'],
    bed_capacity: 350,
    current_availability: { available_beds: 85, icu_available: 8 },
    is_emergency_available: true,
    is_verified: true
  },
  {
    id: 'facility-3',
    name: 'Wellness Clinic',
    type: 'clinic',
    address: { street: '789 Health St', city: 'Medical City', state: 'CA', zip: '90212' },
    coordinates: { lat: 34.0422, lng: -118.2337 },
    phone: '+1-555-0102',
    email: 'hello@wellnessclinic.com',
    operating_hours: { monday: '8:00 AM - 6:00 PM', tuesday: '8:00 AM - 6:00 PM', wednesday: '8:00 AM - 6:00 PM', thursday: '8:00 AM - 6:00 PM', friday: '8:00 AM - 5:00 PM', saturday: '9:00 AM - 2:00 PM', sunday: 'Closed' },
    services: ['General Practice', 'Vaccinations', 'Health Screenings', 'Family Medicine'],
    bed_capacity: 10,
    current_availability: { available_beds: 5 },
    is_emergency_available: false,
    is_verified: true
  },
  {
    id: 'facility-4',
    name: 'MedPlus Pharmacy',
    type: 'pharmacy',
    address: { street: '321 Medicine Lane', city: 'Medical City', state: 'CA', zip: '90213' },
    coordinates: { lat: 34.0722, lng: -118.2637 },
    phone: '+1-555-0103',
    email: 'pharmacy@medplus.com',
    operating_hours: { monday: '7:00 AM - 10:00 PM', tuesday: '7:00 AM - 10:00 PM', wednesday: '7:00 AM - 10:00 PM', thursday: '7:00 AM - 10:00 PM', friday: '7:00 AM - 11:00 PM', saturday: '8:00 AM - 11:00 PM', sunday: '8:00 AM - 9:00 PM' },
    services: ['Prescription Fill', '24-hour Service', 'Home Delivery', 'Immunizations'],
    bed_capacity: 0,
    current_availability: { open: true },
    is_emergency_available: false,
    is_verified: true
  },
  {
    id: 'facility-5',
    name: 'Diagnostic Lab Services',
    type: 'lab',
    address: { street: '555 Test Road', city: 'Medical City', state: 'CA', zip: '90214' },
    coordinates: { lat: 34.0322, lng: -118.2237 },
    phone: '+1-555-0104',
    email: 'lab@diagnostics.com',
    operating_hours: { monday: '6:00 AM - 6:00 PM', tuesday: '6:00 AM - 6:00 PM', wednesday: '6:00 AM - 6:00 PM', thursday: '6:00 AM - 6:00 PM', friday: '6:00 AM - 5:00 PM', saturday: '7:00 AM - 12:00 PM', sunday: 'Closed' },
    services: ['Blood Tests', 'MRI', 'CT Scan', 'X-Ray', 'Ultrasound', 'Pathology'],
    bed_capacity: 0,
    current_availability: { open: true, wait_time: 15 },
    is_emergency_available: false,
    is_verified: true
  },
  {
    id: 'facility-6',
    name: 'Red Cross Blood Bank',
    type: 'blood_bank',
    address: { street: '777 Donor Drive', city: 'Medical City', state: 'CA', zip: '90215' },
    coordinates: { lat: 34.0222, lng: -118.2137 },
    phone: '+1-555-0105',
    email: 'bloodbank@redcross.org',
    operating_hours: { monday: '8:00 AM - 8:00 PM', tuesday: '8:00 AM - 8:00 PM', wednesday: '8:00 AM - 8:00 PM', thursday: '8:00 AM - 8:00 PM', friday: '8:00 AM - 6:00 PM', saturday: '9:00 AM - 5:00 PM', sunday: '10:00 AM - 4:00 PM' },
    services: ['Blood Donation', 'Blood Transfusion', 'Platelet Donation', 'Plasma Donation'],
    blood_inventory: { 'A+': 15, 'A-': 8, 'B+': 12, 'B-': 5, 'O+': 20, 'O-': 10, 'AB+': 6, 'AB-': 3 },
    bed_capacity: 0,
    current_availability: { open: true, appointment_available: true },
    is_emergency_available: true,
    is_verified: true
  }
];

// Demo health tips
const DEMO_HEALTH_TIPS = [
  {
    id: 'tip-1',
    title: 'Stay Hydrated',
    content: 'Drink at least 8 glasses of water daily for optimal health. Water helps regulate body temperature, transport nutrients, and flush out toxins.',
    category: 'nutrition'
  },
  {
    id: 'tip-2',
    title: 'Regular Exercise',
    content: 'Aim for at least 150 minutes of moderate aerobic activity or 75 minutes of vigorous activity per week.',
    category: 'fitness'
  },
  {
    id: 'tip-3',
    title: 'Quality Sleep',
    content: 'Adults need 7-9 hours of sleep per night. Good sleep improves memory, mood, and immune function.',
    category: 'wellness'
  },
  {
    id: 'tip-4',
    title: 'Balanced Diet',
    content: 'Eat a variety of fruits, vegetables, whole grains, lean proteins, and healthy fats for optimal nutrition.',
    category: 'nutrition'
  },
  {
    id: 'tip-5',
    title: 'Stress Management',
    content: 'Practice meditation, deep breathing, or yoga to reduce stress levels. Chronic stress can impact your health negatively.',
    category: 'mental_health'
  }
];

// Demo emergency contacts
const DEMO_EMERGENCY_SERVICES = {
  emergency_number: '911',
  ambulance: { number: '911', available: true },
  police: { number: '911', available: true },
  fire: { number: '911', available: true },
  poison_control: { number: '1-800-222-1222', available: true },
  mental_health_crisis: { number: '988', available: true }
};

// Check if we're in demo mode
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Get facilities
router.get('/facilities', optionalAuth, asyncHandler(async (req, res) => {
  const { 
    type, lat, lng, radius = 50, 
    emergency, search, page = 1, limit = 20 
  } = req.query;
  const offset = (page - 1) * limit;

  // Demo mode - return demo facilities
  if (isDemoMode()) {
    let filtered = [...DEMO_FACILITIES];
    
    if (type) {
      filtered = filtered.filter(f => f.type === type);
    }
    
    if (emergency === 'true') {
      filtered = filtered.filter(f => f.is_emergency_available === true);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(f => 
        f.name.toLowerCase().includes(searchLower) ||
        f.services.some(s => s.toLowerCase().includes(searchLower))
      );
    }
    
    // Calculate distance if lat/lng provided
    if (lat && lng) {
      filtered = filtered.map(f => ({
        ...f,
        distance: calculateDistance(parseFloat(lat), parseFloat(lng), f.coordinates.lat, f.coordinates.lng)
      })).sort((a, b) => a.distance - b.distance);
    }
    
    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + parseInt(limit));
    
    return res.json({ 
      facilities: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  }

  let query = `
    SELECT f.*,
      (6371 * acos(
        cos(radians($1)) * cos(radians((f.coordinates->>'lat')::float)) *
        cos(radians((f.coordinates->>'lng')::float) - radians($2)) +
        sin(radians($1)) * sin(radians((f.coordinates->>'lat')::float))
      )) AS distance
    FROM facilities f
    WHERE 1=1
  `;

  const params = [lat || 0, lng || 0];
  let paramIndex = 3;

  if (type) {
    query += ` AND f.type = $${paramIndex}`;
    params.push(type);
    paramIndex++;
  }

  if (emergency === 'true') {
    query += ` AND f.is_emergency_available = TRUE`;
  }

  if (search) {
    query += ` AND f.name ILIKE $${paramIndex}`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  if (lat && lng) {
    query += ` HAVING distance < $${paramIndex}`;
    params.push(parseInt(radius));
    paramIndex++;
  }

  query += ` ORDER BY distance ASC`;
  query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  params.push(limit, offset);

  const result = await pool.query(query, params);

  res.json({ facilities: result.rows });
}));

// Get single facility
router.get('/facilities/:id', optionalAuth, asyncHandler(async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM facilities WHERE id = $1',
    [req.params.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Facility not found' });
  }

  res.json({ facility: result.rows[0] });
}));

// Get nearby facilities
router.get('/nearby', optionalAuth, asyncHandler(async (req, res) => {
  const { lat, lng, type } = req.query;

  // Demo mode
  if (isDemoMode()) {
    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    
    let filtered = DEMO_FACILITIES.filter(f => f.is_verified === true);
    
    if (type) {
      filtered = filtered.filter(f => f.type === type);
    }
    
    const withDistance = filtered.map(f => ({
      ...f,
      distance: calculateDistance(parseFloat(lat), parseFloat(lng), f.coordinates.lat, f.coordinates.lng)
    })).sort((a, b) => a.distance - b.distance).slice(0, 10);
    
    return res.json({ facilities: withDistance });
  }

  if (!lat || !lng) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  const query = `
    SELECT f.*,
      (6371 * acos(
        cos(radians($1)) * cos(radians((f.coordinates->>'lat')::float)) *
        cos(radians((f.coordinates->>'lng')::float) - radians($2)) +
        sin(radians($1)) * sin(radians((f.coordinates->>'lat')::float))
      )) AS distance
    FROM facilities f
    WHERE f.is_verified = TRUE
      ${type ? 'AND f.type = $3' : ''}
    ORDER BY distance ASC
    LIMIT 10
  `;

  const params = type ? [lat, lng, type] : [lat, lng];
  const result = await pool.query(query, params);

  res.json({ facilities: result.rows });
}));

// Get blood banks
router.get('/blood-banks', optionalAuth, asyncHandler(async (req, res) => {
  const { lat, lng, bloodType } = req.query;

  // Demo mode
  if (isDemoMode()) {
    const bloodBanks = DEMO_FACILITIES.filter(f => f.type === 'blood_bank' && f.is_verified === true);
    
    const withDistance = lat && lng ? bloodBanks.map(f => ({
      ...f,
      distance: calculateDistance(parseFloat(lat), parseFloat(lng), f.coordinates.lat, f.coordinates.lng)
    })).sort((a, b) => a.distance - b.distance) : bloodBanks;
    
    return res.json({ bloodBanks: withDistance });
  }

  const query = `
    SELECT f.*,
      (6371 * acos(
        cos(radians($1)) * cos(radians((f.coordinates->>'lat')::float)) *
        cos(radians((f.coordinates->>'lng')::float) - radians($2)) +
        sin(radians($1)) * sin(radians((f.coordinates->>'lat')::float))
      )) AS distance
    FROM facilities f
    WHERE f.type = 'blood_bank' AND f.is_verified = TRUE
    ORDER BY distance ASC
    LIMIT 10
  `;

  const result = await pool.query(query, [lat || 0, lng || 0]);

  res.json({ bloodBanks: result.rows });
}));

// Get emergency services
router.get('/emergency-services', optionalAuth, asyncHandler(async (req, res) => {
  const { lat, lng } = req.query;

  // Demo mode
  if (isDemoMode()) {
    const hospitals = DEMO_FACILITIES.filter(f => f.is_emergency_available === true);
    
    const withDistance = lat && lng ? hospitals.map(f => ({
      ...f,
      distance: calculateDistance(parseFloat(lat), parseFloat(lng), f.coordinates.lat, f.coordinates.lng)
    })).sort((a, b) => a.distance - b.distance).slice(0, 5) : hospitals.slice(0, 5);
    
    return res.json({
      emergencyServices: {
        hospitals: withDistance,
        ...DEMO_EMERGENCY_SERVICES
      }
    });
  }

  if (!lat || !lng) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  // Get hospitals with emergency services
  const hospitalsQuery = `
    SELECT f.*,
      (6371 * acos(
        cos(radians($1)) * cos(radians((f.coordinates->>'lat')::float)) *
        cos(radians((f.coordinates->>'lng')::float) - radians($2)) +
        sin(radians($1)) * sin(radians((f.coordinates->>'lat')::float))
      )) AS distance
    FROM facilities f
    WHERE f.is_emergency_available = TRUE
    ORDER BY distance ASC
    LIMIT 5
  `;

  const hospitals = await pool.query(hospitalsQuery, [lat, lng]);

  res.json({
    emergencyServices: {
      hospitals: hospitals.rows,
      ambulance: {
        number: '911', // Local emergency number
        bookingAvailable: true
      },
      police: {
        number: '911'
      },
      fire: {
        number: '911'
      }
    }
  });
}));

// Get health tips
router.get('/health-tips', optionalAuth, asyncHandler(async (req, res) => {
  // Demo mode
  if (isDemoMode()) {
    return res.json({ healthTips: DEMO_HEALTH_TIPS });
  }
  
  res.json({ healthTips: DEMO_HEALTH_TIPS });
}));

// Check medicine availability
router.get('/medicines', optionalAuth, asyncHandler(async (req, res) => {
  const { name, lat, lng } = req.query;

  if (!name) {
    return res.status(400).json({ error: 'Medicine name is required' });
  }

  // Demo mode - return demo medicines
  if (isDemoMode()) {
    const medicines = [
      { name: 'Amoxicillin', category: 'Antibiotic', availability: 'available', price: 15.99 },
      { name: 'Ibuprofen', category: 'Pain Relief', availability: 'available', price: 8.99 },
      { name: 'Paracetamol', category: 'Pain Relief', availability: 'available', price: 6.99 },
      { name: 'Aspirin', category: 'Pain Relief', availability: 'available', price: 7.49 },
      { name: 'Cetirizine', category: 'Antihistamine', availability: 'available', price: 12.99 }
    ].filter(m => m.name.toLowerCase().includes(name.toLowerCase()));
    
    return res.json({
      medicines: medicines.length > 0 ? medicines : [{ name, availability: 'unknown', pharmacies: [] }]
    });
  }

  // In production, this would search pharmacy inventory
  // For now, return mock data
  res.json({
    medicines: [
      {
        name: name,
        availability: 'available',
        pharmacies: [
          { name: 'City Pharmacy', distance: 1.2, price: 25.00 },
          { name: 'Health Plus', distance: 2.5, price: 28.00 }
        ]
      }
    ]
  });
}));

// Book transportation
router.post('/transport/book', optionalAuth, asyncHandler(async (req, res) => {
  const { facilityId, pickupLocation, scheduledTime, type } = req.body;

  // In production, integrate with transport API
  res.json({
    booking: {
      id: Date.now().toString(),
      facilityId,
      pickupLocation,
      scheduledTime,
      type: type || 'ambulance',
      status: 'confirmed',
      estimatedArrival: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    }
  });
}));

module.exports = router;
