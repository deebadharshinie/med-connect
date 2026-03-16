# Event Scheduler Application

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) application for creating, managing, scheduling, and tracking events with reminders and notifications.

## Features

### User Features
- User registration and login
- Profile management
- Create, edit, and delete events
- View upcoming events
- View events in calendar format
- Set reminders for events
- Search and filter events
- Mark events as complete or cancelled

### Event Features
Each event includes:
- Event title
- Description
- Date
- Start time & End time
- Location
- Event type (Meeting, Personal, Work, Reminder, Other)
- Reminder time
- Status (Upcoming, Completed, Cancelled)
- Custom color

## Technology Stack

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT Authentication
- bcryptjs for password hashing
- node-cron for scheduled notifications

### Frontend
- React.js with Vite
- Tailwind CSS
- React Router
- Axios
- date-fns
- React Toastify

## Project Structure

```
event-scheduler-app/
├── backend/
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── models/
│   │   ├── User.js            # User model
│   │   └── Event.js           # Event model
│   ├── controllers/
│   │   ├── authController.js  # Authentication logic
│   │   └── eventController.js # Event CRUD operations
│   ├── routes/
│   │   ├── authRoutes.js      # Auth API routes
│   │   └── eventRoutes.js     # Event API routes
│   ├── middleware/
│   │   └── authMiddleware.js  # JWT authentication
│   ├── utils/
│   │   └── scheduler.js       # Cron job for reminders
│   ├── server.js              # Express server entry
│   ├── package.json
│   └── .env.example           # Environment variables template
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx     # Navigation bar
│   │   │   ├── EventCard.jsx  # Event display card
│   │   │   └── EventForm.jsx  # Event creation/edit form
│   │   ├── pages/
│   │   │   ├── Login.jsx      # Login page
│   │   │   ├── Register.jsx   # Registration page
│   │   │   ├── Dashboard.jsx  # Dashboard with stats
│   │   │   ├── Events.jsx     # Events list with filters
│   │   │   ├── CreateEvent.jsx # Create/edit event
│   │   │   └── CalendarView.jsx # Calendar view
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Authentication context
│   │   ├── services/
│   │   │   └── api.js         # API service
│   │   ├── App.jsx           # Main app component
│   │   ├── main.jsx          # React entry point
│   │   └── index.css         # Global styles
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── index.html
│
└── README.md
```

## API Documentation

### Authentication APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |
| GET | /api/auth/profile | Get user profile |
| PUT | /api/auth/profile | Update user profile |
| PUT | /api/auth/password | Update password |

### Event APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/events | Create event |
| GET | /api/events | Get all events |
| GET | /api/events/:id | Get single event |
| PUT | /api/events/:id | Update event |
| DELETE | /api/events/:id | Delete event |
| GET | /api/events/upcoming | Get upcoming events |
| GET | /api/events/stats | Get event statistics |
| PUT | /api/events/:id/complete | Mark event as completed |
| PUT | /api/events/:id/cancel | Cancel event |

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend server:

```bash
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
```

Start the frontend development server:

```bash
npm run dev
```

## Running the Application

1. Start MongoDB
2. Start backend: `cd backend && npm run dev`
3. Start frontend: `cd frontend && npm run dev`
4. Open browser at `http://localhost:3000`

## Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/event-scheduler
JWT_SECRET=your_super_secret_key
```

## Security Features
- JWT authentication
- Password hashing with bcryptjs
- Protected routes
- CORS configuration
- Input validation

## Notification System
The application uses node-cron to check for upcoming events every 10 minutes and sends reminders. In production, integrate with:
- Nodemailer for email notifications
- Twilio for SMS notifications
- Firebase for push notifications

## Deployment

### Backend
Deploy on Render, Railway, or Heroku

### Frontend
Deploy on Vercel or Netlify

### Database
Use MongoDB Atlas for cloud database

## License

ISC
