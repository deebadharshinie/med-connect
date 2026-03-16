# MedConnect Healthcare Platform

A comprehensive healthcare management system with telemedicine capabilities, appointment booking, medical records management, and emergency services.

## Features

- **User Authentication**: Secure login and signup with JWT tokens
- **Provider Directory**: Browse and search healthcare providers by specialty
- **Appointment Booking**: Book in-person or video consultations
- **Medical Records**: Store and manage health records, lab results, vaccinations
- **Emergency Services**: Quick access to emergency contacts and nearby facilities
- **Health Resources**: Find nearby hospitals, pharmacies, blood banks
- **Video Consultations**: Real-time video consultations with providers

## Quick Start

### Prerequisites

- Node.js 14+ 
- npm 6+

### Installation

1. **Install dependencies for both backend and frontend:**

```bash
# Install all dependencies
cd backend && npm install
cd ../frontend && npm install
```

Or use the root script:
```bash
npm run install:all
```

### Running the Application

**Start Backend (Port 5000):**
```bash
cd backend && npm start
```

**Start Frontend (Port 3000):**
```bash
cd frontend && npm start
```

Or run both together:
```bash
npm run dev
```

## Demo Mode

The application runs in **demo mode** by default without requiring a database. Use these demo accounts:

| Role | Email | Password |
|------|-------|----------|
| Patient | patient@demo.com | demo1234 |
| Provider | provider@demo.com | demo1234 |
| Admin | admin@demo.com | demo1234 |
| CHW | chw@demo.com | demo1234 |

### Demo Features

- ✅ User authentication (login/signup)
- ✅ Provider browsing with 8 healthcare providers
- ✅ Appointment booking (stored in memory)
- ✅ Medical records viewing
- ✅ Emergency services and facilities
- ✅ Health resources and tips

## Tech Stack

### Backend
- Node.js + Express
- PostgreSQL (optional)
- JWT Authentication
- Socket.io for real-time features
- Redis for caching

### Frontend
- React 18
- React Router
- Zustand (state management)
- Axios (API calls)
- Framer Motion (animations)

## Project Structure

```
medconnect-healthcare/
├── backend/
│   ├── src/
│   │   ├── db/          # Database configuration
│   │   ├── middleware/  # Auth, error handling
│   │   ├── routes/      # API endpoints
│   │   └── sockets/     # Real-time handlers
│   └── .env            # Environment variables
├── frontend/
│   ├── src/
│   │   ├── api/        # API service
│   │   ├── components/ # UI components
│   │   ├── pages/      # Page components
│   │   ├── store/      # State management
│   │   └── styles/     # CSS styles
│   └── .env           # Environment variables
└── package.json       # Root scripts
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/me` - Get current user

### Providers
- `GET /api/v1/providers` - List all providers
- `GET /api/v1/providers/:id` - Get provider details
- `GET /api/v1/providers/:id/availability` - Get available slots
- `GET /api/v1/providers/:id/reviews` - Get provider reviews

### Appointments
- `GET /api/v1/appointments` - List user appointments
- `POST /api/v1/appointments` - Book appointment
- `PUT /api/v1/appointments/:id` - Update appointment
- `POST /api/v1/appointments/:id/cancel` - Cancel appointment

### Medical Records
- `GET /api/v1/records` - List medical records
- `POST /api/v1/records` - Add new record
- `GET /api/v1/records/types` - Get record types

### Resources
- `GET /api/v1/resources/facilities` - List facilities
- `GET /api/v1/resources/nearby` - Get nearby facilities
- `GET /api/v1/resources/emergency-services` - Get emergency services
- `GET /api/v1/resources/health-tips` - Get health tips
- `GET /api/v1/resources/medicines` - Check medicine availability

## Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development
DEMO_MODE=true
JWT_SECRET=your-secret-key
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api/v1
```

## Production Deployment

1. Set `DEMO_MODE=false` in backend .env
2. Configure PostgreSQL database
3. Set secure JWT_SECRET
4. Configure Redis for caching
5. Build frontend: `npm run build`
6. Start backend: `npm start`

## License

MIT License - Created for healthcare demonstration purposes.
