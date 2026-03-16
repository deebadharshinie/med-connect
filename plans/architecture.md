# MedConnect - Healthcare Platform Architecture

## Project Overview

**Project Name:** MedConnect  
**Project Type:** Cross-platform Healthcare Application  
**Core Functionality:** A digital health platform bridging healthcare gaps in underserved communities through telemedicine, health resources, and provider networks  
**Target Users:** Patients, Healthcare Providers, Community Health Workers, Administrators  
**Geographic Focus:** Underserved communities with low-bandwidth connectivity

---

## System Context Diagram

```mermaid
flowchart TB
    subgraph External_Services
        Twilio[Twilio SMS/USSD]
        Stripe[Payment Gateways]
        GovDB[Government Health DB]
        Maps[Google Maps/OpenStreetMap]
        WhatsApp[WhatsApp Business API]
    end
    
    subgraph Users
        Patient[Patients]
        Provider[Healthcare Providers]
        CHW[Community Health Workers]
        Admin[Administrators]
    end
    
    subgraph MedConnect_Platform
        subgraph Frontend
            WebApp[React Web App]
            MobileApp[React Native Mobile]
            PWA[Progressive Web App]
        end
        
        subgraph Backend
            API[Node.js/Express API]
            Auth[Auth Service]
            Telemed[Telemedicine Service]
            Appointment[Appointment Service]
            EHR[Electronic Health Records]
            Resource[Resource Locator]
            Payment[Payment Service]
            Notification[Notification Service]
        end
        
        subgraph Data_Layer
            PostgreSQL[(PostgreSQL)]
            Redis[(Redis Cache)]
            S3[Object Storage]
        end
        
        subgraph Real_Time
            WebRTC[WebRTC Video]
            SocketIO[Socket.io Chat]
        end
    end
    
    User --> WebApp
    User --> MobileApp
    User --> PWA
    
    WebApp --> API
    MobileApp --> API
    PWA --> API
    
    API --> Auth
    API --> Telemed
    API --> Appointment
    API --> EHR
    API --> Resource
    API --> Payment
    API --> Notification
    
    Auth --> PostgreSQL
    Telemed --> PostgreSQL
    Appointment --> PostgreSQL
    EHR --> PostgreSQL
    Resource --> PostgreSQL
    Payment --> PostgreSQL
    
    Telemed --> WebRTC
    Telemed --> SocketIO
    
    API --> Redis
    API --> S3
    
    API --> Twilio
    API --> Stripe
    API --> Maps
    API --> GovDB
    API --> WhatsApp
```

---

## High-Level System Architecture

### Technology Stack Summary

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Frontend Web | React 18+ | Component-based, ecosystem, PWA support |
| Mobile | React Native | Cross-platform, shared codebase |
| Backend | Node.js/Express | Real-time capabilities, JSON native |
| Database | PostgreSQL | ACID compliance, complex queries |
| Cache | Redis | Session management, caching |
| Real-time | WebRTC + Socket.io | Video chat, messaging |
| Storage | AWS S3 | Document/image storage |
| CDN | AWS CloudFront | Global content delivery |

### Architecture Pattern: Microservices with API Gateway

```mermaid
flowchart LR
    subgraph Client_Layer
        Web[Web App]
        Mobile[Mobile App]
        PWA[PWA]
    end
    
    subgraph API_Gateway
        Gateway[API Gateway / Load Balancer]
        Auth[Authentication Middleware]
        Rate[Rate Limiting]
    end
    
    subgraph Services
        AuthSvc[Auth Service]
        UserSvc[User Service]
        ProviderSvc[Provider Service]
        AppointmentSvc[Appointment Service]
        TelemedSvc[Telemedicine Service]
        EHRsvc[EHR Service]
        ResourceSvc[Resource Service]
        PaymentSvc[Payment Service]
        NotificationSvc[Notification Service]
    end
    
    subgraph Data
        PG[(PostgreSQL)]
        Redis[(Redis)]
    end
    
    Web --> Gateway
    Mobile --> Gateway
    PWA --> Gateway
    
    Gateway --> AuthSvc
    Gateway --> UserSvc
    Gateway --> ProviderSvc
    Gateway --> AppointmentSvc
    Gateway --> TelemedSvc
    Gateway --> EHRsvc
    Gateway --> ResourceSvc
    Gateway --> PaymentSvc
    Gateway --> NotificationSvc
    
    AuthSvc --> PG
    UserSvc --> PG
    ProviderSvc --> PG
    AppointmentSvc --> PG
    TelemedSvc --> PG
    EHRsvc --> PG
    ResourceSvc --> PG
    PaymentSvc --> PG
    NotificationSvc --> Redis
```

---

## Data Architecture

### Core Data Models

```mermaid
erDiagram
    User ||--o{ UserRole : has
    User ||--o{ UserProfile : has
    User ||--o{ EmergencyContact : has
    User ||--o{ FamilyLink : belongs_to
    Patient ||--o{ Appointment : books
    Patient ||--o{ Consultation : has
    Patient ||--o{ MedicalRecord : has
    Patient ||--o{ Prescription : has
    Patient ||--o{ Allergy : has
    Provider ||--o{ Consultation : conducts
    Provider ||--o{ Prescription : writes
    Provider ||--o{ Schedule : has
    Provider ||--o{ Review : receives
    Facility ||--o{ Provider : employs
    Facility ||--o{ Service : offers
    Facility ||--o{ Appointment : hosts
    Appointment ||--o{ Reminder : has
    Consultation ||--o{ Prescription : generates
    Consultation ||--o{ ConsultationNote : has
```

### Database Schema Design

#### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255),
    role USER_ROLE NOT NULL,
    status USER_STATUS DEFAULT 'active',
    email_verified BOOLEAN DEFAULT FALSE,
    phone_verified BOOLEAN DEFAULT FALSE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    preferred_language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_role ON users(role);
```

#### User Profiles Table
```sql
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    date_of_birth DATE,
    gender VARCHAR(20),
    blood_type VARCHAR(5),
    address JSONB,
    emergency_info JSONB,
    avatar_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Providers Table
```sql
CREATE TABLE providers (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    license_number VARCHAR(100),
    license_verified BOOLEAN DEFAULT FALSE,
    specialty VARCHAR(100),
    qualifications JSONB,
    years_experience INTEGER,
    consultation_fee DECIMAL(10,2),
    rating DECIMAL(3,2) DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    availability_status AVAILABILITY DEFAULT 'available',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Facilities Table
```sql
CREATE TABLE facilities (
    id UUID PRIMARY KEY,
    name VARCHAR(255),
    type FACILITY_TYPE,
    address JSONB,
    coordinates JSONB,
    phone VARCHAR(20),
    email VARCHAR(255),
    operating_hours JSONB,
    services JSONB,
    bed_capacity INTEGER,
    current_availability JSONB,
    is_emergency_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Appointments Table
```sql
CREATE TABLE appointments (
    id UUID PRIMARY KEY,
    patient_id UUID REFERENCES users(id),
    provider_id UUID REFERENCES providers(id),
    facility_id UUID REFERENCES facilities(id),
    appointment_type APPOINTMENT_TYPE,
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
```

#### Consultations Table
```sql
CREATE TABLE consultations (
    id UUID PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id),
    patient_id UUID REFERENCES users(id),
    provider_id UUID REFERENCES providers(id),
    consultation_type CONSULTATION_TYPE,
    status CONSULTATION_STATUS DEFAULT 'pending',
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    symptoms TEXT,
    diagnosis TEXT,
    notes TEXT,
    follow_up_required BOOLEAN DEFAULT FALSE,
    follow_up_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Medical Records Table
```sql
CREATE TABLE medical_records (
    id UUID PRIMARY KEY,
    patient_id UUID REFERENCES users(id),
    record_type RECORD_TYPE,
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
```

#### Prescriptions Table
```sql
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY,
    consultation_id UUID REFERENCES consultations(id),
    patient_id UUID REFERENCES users(id),
    provider_id UUID REFERENCES providers(id),
    prescription_date DATE NOT NULL,
    medications JSONB NOT NULL,
    instructions TEXT,
    valid_until DATE,
    is_digital_signed BOOLEAN DEFAULT FALSE,
    signature_hash VARCHAR(255),
    status PRESCRIPTION_STATUS DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## API Architecture

### REST API Endpoints

#### Authentication Endpoints
```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh-token
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/verify-phone
POST   /api/v1/auth/enable-2fa
POST   /api/v1/auth/disable-2fa
GET    /api/v1/auth/me
```

#### User Endpoints
```
GET    /api/v1/users/profile
PUT    /api/v1/users/profile
POST   /api/v1/users/avatar
GET    /api/v1/users/emergency-contacts
POST   /api/v1/users/emergency-contacts
PUT    /api/v1/users/emergency-contacts/:id
DELETE /api/v1/users/emergency-contacts/:id
GET    /api/v1/users/family
POST   /api/v1/users/family/link
DELETE /api/v1/users/family/:id
GET    /api/v1/users/medical-history
POST   /api/v1/users/allergies
PUT    /api/v1/users/allergies/:id
DELETE /api/v1/users/allergies/:id
```

#### Provider Endpoints
```
GET    /api/v1/providers
GET    /api/v1/providers/:id
POST   /api/v1/providers/register
PUT    /api/v1/providers/profile
GET    /api/v1/providers/:id/availability
PUT    /api/v1/providers/:id/availability
GET    /api/v1/providers/:id/reviews
POST   /api/v1/providers/:id/reviews
GET    /api/v1/providers/:id/schedule
POST   /api/v1/providers/schedule
```

#### Appointment Endpoints
```
GET    /api/v1/appointments
POST   /api/v1/appointments
GET    /api/v1/appointments/:id
PUT    /api/v1/appointments/:id
DELETE /api/v1/appointments/:id
POST   /api/v1/appointments/:id/reschedule
POST   /api/v1/appointments/:id/cancel
GET    /api/v1/appointments/:id/qr
POST   /api/v1/appointments/:id/check-in
GET    /api/v1/appointments/available-slots
```

#### Telemedicine Endpoints
```
POST   /api/v1/consultations/start
GET    /api/v1/consultations/:id
POST   /api/v1/consultations/:id/end
POST   /api/v1/consultations/:id/notes
GET    /api/v1/consultations/queue
PUT    /api/v1/consultations/:id/status
GET    /api/v1/consultations/room/:id/token
```

#### Health Records Endpoints
```
GET    /api/v1/records
POST   /api/v1/records
GET    /api/v1/records/:id
DELETE /api/v1/records/:id
GET    /api/v1/records/types
GET    /api/v1/records/export
POST   /api/v1/records/import
GET    /api/v1/records/lab-results
GET    /api/v1/records/vaccinations
```

#### Resource Locator Endpoints
```
GET    /api/v1/resources/facilities
GET    /api/v1/resources/facilities/:id
GET    /api/v1/resources/nearby
GET    /api/v1/resources/medicines
GET    /api/v1/resources/blood-banks
GET    /api/v1/resources/emergency-services
POST   /api/v1/resources/transport/book
```

#### Payment Endpoints
```
POST   /api/v1/payments/create-intent
POST   /api/v1/payments/confirm
POST   /api/v1/payments/webhook
GET    /api/v1/payments/history
GET    /api/v1/payments/:id
POST   /api/v1/payments/refund
GET    /api/v1/payments/methods
POST   /api/v1/payments/insurance/claim
```

### GraphQL Alternative (Optional)

For complex queries, consider GraphQL:
```
type Query {
  user(id: ID!): User
  users(filters: UserFilters, pagination: Pagination): UserConnection
  providers(filters: ProviderFilters, pagination: Pagination): ProviderConnection
  appointments(userId: ID!, status: AppointmentStatus): [Appointment]
  medicalRecords(patientId: ID!): [MedicalRecord]
}

type Mutation {
  createUser(input: CreateUserInput!): User
  updateUser(id: ID!, input: UpdateUserInput!): User
  bookAppointment(input: BookAppointmentInput!): Appointment
  startConsultation(appointmentId: ID!): Consultation
}
```

---

## Security & Compliance Architecture

### Authentication & Authorization

```mermaid
flowchart TB
    subgraph Auth_Flow
        Request[Client Request]
        Gateway[API Gateway]
        JWT[JWT Validation]
        RBAC[RBAC Check]
        2FA[2FA Verification]
        Rate[Rate Limiting]
        Service[Service]
    end
    
    Request --> Gateway
    Gateway --> JWT
    JWT --> 2FA
    2FA --> RBAC
    RBAC --> Rate
    Rate --> Service
```

### Security Measures

| Category | Implementation |
|----------|-----------------|
| Authentication | JWT with short expiry (15min), refresh tokens (7 days) |
| Password | bcrypt hashing (cost factor 12), minimum 8 chars |
| 2FA | TOTP-based, SMS backup for feature phones |
| Encryption at Rest | AES-256 for sensitive fields, pgcrypto extension |
| Encryption in Transit | TLS 1.3, certificate pinning for mobile |
| Session Management | Redis-backed sessions, secure httpOnly cookies |
| Rate Limiting | 100 req/min for auth, 1000 req/min for reads |
| Audit Logging | All data access logged with user, IP, timestamp |

### HIPAA Compliance Implementation

```mermaid
flowchart LR
    subgraph Data_Classification
        PHI[Protected Health Information]
        PII[Personal Identifiable Info]
        Public[Public Data]
    end
    
    subgraph Security_Controls
        Encrypt[Encryption]
        Access[Access Control]
        Audit[Audit Logs]
        Backup[Encrypted Backups]
    end
    
    subgraph Compliance
        BAA[Business Associate Agreement]
        Training[Staff Training]
        Incident[Incident Response]
    end
    
    PHI --> Encrypt
    PHI --> Access
    PHI --> Audit
    PHI --> Backup
    
    PHI --> BAA
    PHI --> Training
    PHI --> Incident
```

---

## Real-Time Communication Architecture

### Video Consultation (WebRTC)

```mermaid
sequenceDiagram
    participant Patient
    participant Signaling as Signaling Server
    participant Provider
    
    Patient->>Signaling: Join room
    Provider->>Signaling: Join room
    Signaling-->>Patient: Provider joined
    Signaling-->>Provider: Patient joined
    
    Patient->>Signaling: Offer SDP
    Signaling-->>Provider: Offer SDP
    Provider->>Signaling: Answer SDP
    Signaling-->>Patient: Answer SDP
    
    Patient->>Provider: Direct WebRTC media stream
    Provider->>Patient: Direct WebRTC media stream
    
    Note over Patient,Provider: Encrypted peer-to-peer video
    
    Patient->>Signaling: End call
    Signaling-->>Provider: Call ended
```

### Chat System (Socket.io)

```mermaid
flowchart TB
    subgraph Client
        WebClient[Web App]
        MobileClient[Mobile App]
    end
    
    subgraph Server
        LB[Load Balancer]
        SocketCluster[Socket.io Cluster]
        RedisAdaptor[Redis Adapter]
        Auth[Auth Middleware]
        ChatService[Chat Service]
    end
    
    subgraph Storage
        MongoDB[(MongoDB)]
    end
    
    WebClient --> SocketCluster
    MobileClient --> SocketCluster
    SocketCluster --> RedisAdaptor
    RedisAdaptor --> SocketCluster
    SocketCluster --> Auth
    Auth --> ChatService
    ChatService --> MongoDB
```

### Low-Bandwidth Optimization

| Feature | Implementation |
|---------|-----------------|
| Video Quality | Adaptive bitrate (360p/480p/720p based on bandwidth) |
| Audio-Only Mode | Fallback to WebRTC audio only |
| Text Chat | Lightweight Socket.io messages |
| Data Compression | gzip/brotli for all HTTP responses |
| Image Optimization | WebP format, lazy loading, responsive images |
| Offline Queue | Service worker message queue, sync on reconnect |

---

## Infrastructure & Deployment Architecture

### Cloud Infrastructure (AWS)

```mermaid
flowchart TB
    subgraph AWS_Global
        Route53[Route 53 DNS]
        CloudFront[CloudFront CDN]
        WAF[WAF & Shield]
    end
    
    subgraph AWS_Region_1
        subgraph VPC_1
            ALB[Application Load Balancer]
            
            subgraph ECS_Cluster
                API[API Containers]
                Worker[Background Workers]
            end
            
            RDS[(PostgreSQL Primary)]
            ElastiCache[(Redis)]
            S3[S3 Buckets]
        end
    end
    
    subgraph AWS_Region_2
        RDS_Replica[(PostgreSQL Read Replica)]
    end
    
    Route53 --> CloudFront
    CloudFront --> WAF
    WAF --> ALB
    ALB --> ECS_Cluster
    ECS_Cluster --> RDS
    ECS_Cluster --> ElastiCache
    ECS_Cluster --> S3
    RDS --> RDS_Replica
```

### CI/CD Pipeline

```mermaid
flowchart LR
    Dev[Dev] --> Git[Git Push]
    Git --> CI[CI Pipeline]
    
    subgraph CI
        Build[Build]
        Test[Unit Tests]
        Integration[Integration Tests]
        Security[Security Scan]
        Build --> Test --> Integration --> Security
    end
    
    CI --> Staging[Deploy to Staging]
    Staging --> E2E[E2E Tests]
    E2E --> Prod[Deploy to Production]
    
    subgraph Production
        Blue[Blue Environment]
        Green[Green Environment]
    end
    
    Prod --> Blue
    Prod --> Green
```

### Monitoring & Observability

| Metric | Tool | Alert Threshold |
|--------|------|-----------------|
| API Latency | Prometheus + Grafana | p95 > 2s |
| Error Rate | Datadog | > 1% |
| Uptime | Pingdom | < 99.9% |
| CPU/Memory | CloudWatch | > 80% |
| Database Connections | RDS Metrics | > 80% |
| Disk Usage | CloudWatch | > 85% |

---

## Offline-First Architecture

### PWA Service Worker Strategy

```mermaid
flowchart TB
    subgraph Service_Worker
        Cache[Cache Manager]
        Sync[Background Sync]
        Push[Push Notifications]
    end
    
    subgraph Cache_Strategies
        CacheFirst[Cache First]
        NetworkFirst[Network First]
        StaleWhileRevalidate[Stale-While-Revalidate]
    end
    
    subgraph Offline_Data
        IDB[IndexedDB]
        LS[Local Storage]
    end
    
    Request --> Cache
    Cache --> CacheFirst
    Cache --> NetworkFirst
    Cache --> StaleWhileRevalidate
    
    NetworkFirst --> IDB
    NetworkFirst --> LS
    
    Sync --> Push
```

### Offline Capabilities by Feature

| Feature | Offline Support | Implementation |
|---------|-----------------|-----------------|
| User Profile | Read-only | Cache in IndexedDB |
| Medical Records | Read-only (critical) | Full sync on connect |
| Appointments | Full CRUD | Background sync queue |
| Prescriptions | Read-only | Pre-download critical |
| Resource Locator | Read-only | Periodic background sync |
| Chat/Messages | Queue & sync | Background sync |
| Emergency Info | Full offline | Always available local |

---

## Implementation Phases

### Phase 1: Foundation (Months 1-3)

**Goal:** Core platform launch with basic functionality

| Week | Deliverables |
|------|--------------|
| 1-2 | Project setup, CI/CD, infrastructure |
| 3-4 | User authentication system |
| 5-6 | Provider registration & verification |
| 7-8 | Basic appointment booking |
| 9-10 | Telemedicine (video/audio) |
| 11-12 | Resource locator with maps |
| 13 | Testing & bug fixes |

### Phase 2: Core Features (Months 4-6)

| Week | Deliverables |
|------|--------------|
| 14-15 | Electronic Health Records |
| 16-17 | Prescription management |
| 18-19 | Payment integration |
| 20-21 | SMS/WhatsApp notifications |
| 22-23 | Basic offline mode |
| 24 | Testing & optimization |

### Phase 3: Advanced Features (Months 7-9)

| Week | Deliverables |
|------|--------------|
| 25-26 | AI symptom checker |
| 27-28 | Community health worker tools |
| 29-30 | Insurance integration |
| 31-32 | Advanced analytics |
| 33-34 | Multi-language support |
| 35-36 | Testing & polish |

### Phase 4: Scale & Optimize (Months 10-12)

| Week | Deliverables |
|------|--------------|
| 37-38 | Performance optimization |
| 39-40 | Feature phone support (USSD) |
| 41-42 | Government system integration |
| 43-44 | Advanced offline capabilities |
| 45-46 | ML predictions |
| 47-48 | Testing, launch preparation |

---

## Key Architectural Decisions

| Decision | Rationale | Trade-off |
|----------|-----------|-----------|
| Node.js over Django | Better real-time support, shared JS | Less batteries-included |
| PostgreSQL over NoSQL | ACID for medical records | Less flexible schema |
| React over Vue | Larger ecosystem, PWA support | Larger bundle size |
| WebRTC for video | Direct peer-to-peer, low latency | NAT traversal complexity |
| Redis for sessions | Fast, scalable sessions | Memory cost |
| PWA for web | Offline support, push notifications | Limited iOS support initially |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Page load (3G) | < 3 seconds |
| API response time | < 200ms p95 |
| Video call success rate | > 95% |
| System uptime | 99.9% |
| Time to emergency services | < 30 seconds |
| User retention (30-day) | > 60% |
| Provider utilization | > 70% |

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Low-bandwidth connectivity | Aggressive caching, text-first, audio-only fallback |
| Security breaches | Regular pen-testing, encrypted everything, audit logs |
| Scalability | Horizontal scaling, read replicas, CDN |
| Regulatory compliance | Legal review, BAA with vendors, privacy by design |
| User adoption | UX testing, accessibility focus, low-literacy UI |
| Feature phone users | USSD fallback, SMS notifications |

---

*Document Version: 1.0*  
*Last Updated: 2026-03-11*
