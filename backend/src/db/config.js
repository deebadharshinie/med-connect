// Check if demo mode - don't try to connect
const isDemoMode = () => process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';

// Only create pool if not in demo mode
let pool;
if (isDemoMode()) {
  // Create a mock pool for demo mode
  pool = {
    query: () => Promise.resolve({ rows: [], rowCount: 0 }),
    connect: () => Promise.resolve({ release: () => {} })
  };
} else {
  pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'medconnect',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
  
  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
  });
}

// Initialize database tables
const initializeDatabase = async () => {
  try {
    const client = await pool.connect();
    try {
      await client.query(`
        -- Enable UUID extension
        CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
        
        -- Create enum types
        DO $ 
          BEGIN 
            CREATE TYPE USER_ROLE AS ENUM ('patient', 'provider', 'chw', 'admin');
            CREATE TYPE USER_STATUS AS ENUM ('active', 'inactive', 'suspended', 'pending');
            CREATE TYPE APPOINTMENT_TYPE AS ENUM ('in_person', 'video', 'audio', 'chat');
            CREATE TYPE APPOINTMENT_STATUS AS ENUM ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show');
            CREATE TYPE CONSULTATION_TYPE AS ENUM ('video', 'audio', 'chat', 'in_person');
            CREATE TYPE CONSULTATION_STATUS AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
            CREATE TYPE PRESCRIPTION_STATUS AS ENUM ('active', 'completed', 'cancelled', 'expired');
            CREATE TYPE FACILITY_TYPE AS ENUM ('hospital', 'clinic', 'pharmacy', 'lab', 'blood_bank');
            CREATE TYPE AVAILABILITY AS ENUM ('available', 'busy', 'offline');
          EXCEPTION 
            WHEN duplicate_object THEN null;
          END
        $;

        -- Users table
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          email VARCHAR(255) UNIQUE,
          phone VARCHAR(20) UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          role USER_ROLE NOT NULL DEFAULT 'patient',
          status USER_STATUS DEFAULT 'active',
          email_verified BOOLEAN DEFAULT FALSE,
          phone_verified BOOLEAN DEFAULT FALSE,
          two_factor_enabled BOOLEAN DEFAULT FALSE,
          two_factor_secret VARCHAR(255),
          preferred_language VARCHAR(10) DEFAULT 'en',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- User profiles table
        CREATE TABLE IF NOT EXISTS user_profiles (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          first_name VARCHAR(100),
          last_name VARCHAR(100),
          date_of_birth DATE,
          gender VARCHAR(20),
          blood_type VARCHAR(5),
          address JSONB,
          emergency_info JSONB,
          avatar_url VARCHAR(500),
          medical_history JSONB,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Providers table
        CREATE TABLE IF NOT EXISTS providers (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          license_number VARCHAR(100),
          license_verified BOOLEAN DEFAULT FALSE,
          specialty VARCHAR(100),
          qualifications JSONB,
          years_experience INTEGER DEFAULT 0,
          consultation_fee DECIMAL(10,2) DEFAULT 0,
          rating DECIMAL(3,2) DEFAULT 0,
          review_count INTEGER DEFAULT 0,
          availability_status AVAILABILITY DEFAULT 'available',
          bio TEXT,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Facilities table
        CREATE TABLE IF NOT EXISTS facilities (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name VARCHAR(255) NOT NULL,
          type FACILITY_TYPE NOT NULL,
          address JSONB,
          coordinates JSONB,
          phone VARCHAR(20),
          email VARCHAR(255),
          operating_hours JSONB,
          services JSONB,
          bed_capacity INTEGER,
          current_availability JSONB,
          is_emergency_available BOOLEAN DEFAULT FALSE,
          is_verified BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Appointments table
        CREATE TABLE IF NOT EXISTS appointments (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          patient_id UUID REFERENCES users(id),
          provider_id UUID REFERENCES users(id),
          facility_id UUID REFERENCES facilities(id),
          appointment_type APPOINTMENT_TYPE DEFAULT 'in_person',
          status APPOINTMENT_STATUS DEFAULT 'scheduled',
          scheduled_at TIMESTAMP NOT NULL,
          duration_minutes INTEGER DEFAULT 30,
          reason TEXT,
          notes TEXT,
          qr_code VARCHAR(100),
          check_in_time TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Consultations table
        CREATE TABLE IF NOT EXISTS consultations (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          appointment_id UUID REFERENCES appointments(id),
          patient_id UUID REFERENCES users(id),
          provider_id UUID REFERENCES users(id),
          consultation_type CONSULTATION_TYPE NOT NULL,
          status CONSULTATION_STATUS DEFAULT 'pending',
          start_time TIMESTAMP,
          end_time TIMESTAMP,
          symptoms TEXT,
          diagnosis TEXT,
          notes TEXT,
          room_id VARCHAR(100),
          follow_up_required BOOLEAN DEFAULT FALSE,
          follow_up_date DATE,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        -- Medical records table
        CREATE TABLE IF NOT EXISTS medical_records (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          patient_id UUID REFERENCES users(id),
          record_type VARCHAR(50),
          title VARCHAR(255),
          description TEXT,
          document_url VARCHAR(500),
          document_type VARCHAR(50),
          file_size INTEGER,
          metadata JSONB,
          is_verified BOOLEAN DEFAULT FALSE,
          verified_by UUID REFERENCES users(id),
          verified_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Prescriptions table
        CREATE TABLE IF NOT EXISTS prescriptions (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          consultation_id UUID REFERENCES consultations(id),
          patient_id UUID REFERENCES users(id),
          provider_id UUID REFERENCES users(id),
          prescription_date DATE NOT NULL,
          medications JSONB NOT NULL,
          instructions TEXT,
          valid_until DATE,
          is_digital_signed BOOLEAN DEFAULT FALSE,
          signature_hash VARCHAR(255),
          status PRESCRIPTION_STATUS DEFAULT 'active',
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Emergency contacts table
        CREATE TABLE IF NOT EXISTS emergency_contacts (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID REFERENCES users(id) ON DELETE CASCADE,
          name VARCHAR(100) NOT NULL,
          relationship VARCHAR(50),
          phone VARCHAR(20) NOT NULL,
          email VARCHAR(255),
          is_primary BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Family links table
        CREATE TABLE IF NOT EXISTS family_links (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID REFERENCES users(id),
          linked_user_id UUID REFERENCES users(id),
          relationship VARCHAR(50),
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Reviews table
        CREATE TABLE IF NOT EXISTS reviews (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          provider_id UUID REFERENCES users(id),
          patient_id UUID REFERENCES users(id),
          appointment_id UUID REFERENCES appointments(id),
          rating INTEGER CHECK (rating >= 1 AND rating <= 5),
          comment TEXT,
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Schedules table
        CREATE TABLE IF NOT EXISTS schedules (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          provider_id UUID REFERENCES users(id),
          day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
          start_time TIME NOT NULL,
          end_time TIME NOT NULL,
          is_available BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Audit logs table
        CREATE TABLE IF NOT EXISTS audit_logs (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID REFERENCES users(id),
          action VARCHAR(100) NOT NULL,
          resource_type VARCHAR(50),
          resource_id UUID,
          ip_address VARCHAR(45),
          user_agent TEXT,
          details JSONB,
          created_at TIMESTAMP DEFAULT NOW()
        );

        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
        CREATE INDEX IF NOT EXISTS idx_appointments_provider ON appointments(provider_id);
        CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
        CREATE INDEX IF NOT EXISTS idx_consultations_patient ON consultations(patient_id);
        CREATE INDEX IF NOT EXISTS idx_consultations_provider ON consultations(provider_id);
        CREATE INDEX IF NOT EXISTS idx_medical_records_patient ON medical_records(patient_id);
        CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions(patient_id);
        CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
      `);
      
      console.log('Database initialized successfully');
    } finally {
      client.release();
    }
  } catch (error) {
    console.warn('Database initialization skipped (running in demo mode):', error.message);
    process.env.DEMO_MODE = 'true';
  }
};

// Run initialization only if not in demo mode
if (!isDemoMode()) {
  initializeDatabase();
}

module.exports = { pool, initializeDatabase, isDemoMode };
