# Doctor Appointment System

A comprehensive client-server application for managing doctor appointments with a Teams-like weekly calendar interface.

## Features

### Authentication System
- **Role-based login** for doctors and patients
- **JWT-based authentication** with secure token management
- **User registration** with role selection (doctor/patient)

### Doctor Features
- **Weekly Calendar View**: Microsoft Teams-inspired weekly calendar interface
- **Appointment Management**: Create, approve/reject, and manage appointments
- **Patient Check-in/Check-out**: Track patient visits (only one at a time per day)
- **Conflict Detection**: Prevents double-booking with real-time availability checking
- **24-hour Cancellation Rule**: Enforce cancellation policies
- **Status Management**: Track appointment status through the entire lifecycle

### Patient Features
- **Appointment Requests**: Request appointments with preferred doctors
- **Calendar View**: View upcoming appointments in an organized layout
- **Real-time Status**: See appointment status (requested, approved, rejected, etc.)
- **Appointment History**: View completed, cancelled, and rejected appointments
- **Cancellation**: Cancel appointments (24-hour rule applies)
- **Same-day Booking**: Request appointments for the current day

### Technical Features
- **Slot Management**: Prevents double-booking with availability checking
- **Responsive Design**: Modern UI with Tailwind CSS
- **Real-time Updates**: Instant status updates across the interface
- **Scalable Architecture**: Clean separation of concerns for future enhancements

## Tech Stack

### Backend (Server)
- **Node.js** - Runtime environment
- **Express.js** - Web framework  
- **SQLite3** - Database (lightweight and portable)
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing
- **CORS** - Cross-origin resource sharing

### Frontend (Client)
- **Next.js** - React framework with SSR capabilities
- **React** - UI library with hooks
- **Tailwind CSS** - Utility-first CSS framework
- **React Hook Form** - Form management and validation
- **Axios** - HTTP client for API calls
- **Lucide React** - Modern icon library
- **date-fns** - Date utility library

## Project Structure

```
doctor-appointment/
├── server/                 # Backend application
│   ├── config/            # Database configuration
│   │   └── database.js    # SQLite setup and table creation
│   ├── middleware/        # Authentication middleware
│   │   └── auth.js        # JWT authentication and authorization
│   ├── routes/           # API routes
│   │   ├── auth.js       # Authentication endpoints
│   │   └── appointments.js # Appointment management endpoints
│   ├── scripts/          # Database initialization
│   │   └── init-db.js    # Sample data setup
│   ├── database/         # SQLite database files (auto-created)
│   ├── server.js         # Main server file
│   ├── package.json      # Server dependencies
│   └── .env             # Environment variables
├── client/               # Frontend application
│   ├── pages/           # Next.js pages
│   │   ├── _app.js      # App wrapper with context providers
│   │   ├── index.js     # Home page (redirects to dashboard)
│   │   ├── login.js     # Authentication page
│   │   └── dashboard.js # Main dashboard
│   ├── components/      # React components
│   │   ├── Layout.js           # Main layout wrapper
│   │   ├── WeeklyCalendar.js   # Doctor's weekly calendar view
│   │   ├── PatientAppointments.js # Patient's appointment list
│   │   └── AppointmentForm.js  # Appointment creation/request form
│   ├── contexts/        # React contexts
│   │   └── AuthContext.js # Authentication state management
│   ├── utils/           # Utility functions
│   │   ├── api.js       # API client functions
│   │   └── helpers.js   # Date/time formatting and utility functions
│   ├── styles/          # Styling
│   │   └── globals.css  # Global styles and Tailwind CSS
│   ├── package.json     # Client dependencies
│   ├── tailwind.config.js # Tailwind CSS configuration
│   ├── postcss.config.js  # PostCSS configuration
│   └── next.config.js     # Next.js configuration
└── README.md            # This file
```

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn package manager

### Backend Setup

1. **Navigate to server directory:**
   ```bash
   cd server
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Initialize the database with sample data:**
   ```bash
   npm run init-db
   ```

4. **Start the server:**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # OR production mode
   npm start
   ```

   Server will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to client directory:**
   ```bash
   cd client
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

   Client will run on `http://localhost:3000`

### Quick Start

1. **Clone and setup both server and client as described above**

2. **Access the application:**
   - Open `http://localhost:3000` in your browser
   - Use demo credentials to login:
     - **Doctor**: `dr.smith` / `doctor123`
     - **Patient**: `patient1` / `patient123`

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login  
- `GET /api/auth/doctors` - Get list of doctors

### Appointments
- `GET /api/appointments` - Get user's appointments (with filtering)
- `POST /api/appointments` - Create new appointment
- `PATCH /api/appointments/:id/status` - Update appointment status
- `POST /api/appointments/:id/checkin` - Check-in patient (doctors only)
- `POST /api/appointments/:id/checkout` - Check-out patient (doctors only)
- `DELETE /api/appointments/:id` - Delete appointment (doctors only)
- `GET /api/appointments/check-availability` - Check time slot availability

## Database Schema

### Users Table
- `id` (Primary Key)
- `username` (Unique)
- `email` (Unique)  
- `password` (Hashed)
- `role` ('doctor' | 'patient')
- `full_name`
- `phone`
- `specialization` (for doctors)
- `created_at`

### Appointments Table
- `id` (Primary Key)
- `doctor_id` (Foreign Key → users.id)
- `patient_id` (Foreign Key → users.id)
- `appointment_date`
- `appointment_time`
- `status` ('requested' | 'approved' | 'rejected' | 'cancelled' | 'completed' | 'checked_in')
- `notes`
- `created_at`
- `updated_at`

### Check-in History Table
- `id` (Primary Key)
- `appointment_id` (Foreign Key → appointments.id)
- `checked_in_at`
- `checked_out_at`

## Key Features Implementation

### Role-Based Access Control
- Doctors can view their weekly calendar and manage all appointments
- Patients can only view/manage their own appointments
- Different UI interfaces based on user role

### Weekly Calendar (Teams-like Interface)
- Grid layout with time slots (9 AM - 5 PM) and days of the week
- Color-coded appointment statuses
- Click-to-view appointment details
- Navigation between weeks
- Responsive design for different screen sizes

### Appointment Status Management
1. **Requested** - Patient submits appointment request
2. **Approved** - Doctor approves the request  
3. **Rejected** - Doctor rejects the request
4. **Checked In** - Patient is checked in for the appointment
5. **Completed** - Patient is checked out after appointment
6. **Cancelled** - Appointment is cancelled (24-hour rule)

### Conflict Prevention
- Real-time availability checking
- Unique constraint on doctor + date + time
- Visual feedback for slot availability

### Business Rules
- **24-hour Cancellation Rule**: Appointments can only be cancelled 24+ hours in advance
- **Single Check-in Rule**: Only one patient can be checked in per doctor per day
- **Same-day Booking**: Patients can request appointments for the current day
- **Status Transitions**: Enforced status flow (requested → approved → checked_in → completed)

## Development Features

### Hot Reload
- Server: `nodemon` for automatic server restart on file changes
- Client: Next.js built-in hot reload for instant UI updates

### Error Handling
- Comprehensive error messages for all API endpoints
- Form validation with real-time feedback
- User-friendly error notifications

### Security
- JWT token-based authentication
- Password hashing with bcrypt
- CORS configuration for secure cross-origin requests
- Input validation and sanitization

## Future Enhancements

- **Email Notifications**: Send appointment confirmations and reminders
- **SMS Integration**: Text message notifications for appointments
- **Calendar Integration**: Sync with Google Calendar, Outlook, etc.
- **Payment Processing**: Handle appointment fees and payments
- **Telemedicine**: Video call integration for remote consultations
- **Multi-clinic Support**: Support for multiple clinic locations
- **Reporting & Analytics**: Appointment statistics and reports
- **Mobile App**: React Native mobile application
- **Advanced Scheduling**: Recurring appointments, waitlists, etc.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the GitHub repository.
