# Smart OD Verification System - Complete Setup Guide

## Project Overview

This is a full-stack application for managing On-Duty (OD) requests with live GPS location tracking, biometric authentication, and email notifications.

**Key Features:**
- ✅ Automatic GPS location detection via browser geolocation API
- ✅ WebAuthn biometric authentication (fingerprint/FaceID/Windows Hello)
- ✅ Live location tracking with admin verification
- ✅ GPS spoof detection (alerts when speed exceeds 150 km/h)
- ✅ Email notifications with professional HTML templates
- ✅ Admin dashboard for approving/rejecting requests
- ✅ Location history with statistics
- ✅ Production-ready error handling

## Project Structure

```
smart-od-system/
├── client/                # React Frontend
│   ├── src/
│   │   ├── pages/        # React pages (ApplyOD, Admin, Dashboard, Track)
│   │   ├── services/     # API client (api.js)
│   │   ├── App.js        # Main app component
│   │   └── index.js      # Entry point
│   ├── package.json
│   ├── .env.example      # Frontend environment template
│   └── .parcel-cache/    # Parcel build cache
│
└── server/               # Node.js/Express Backend
    ├── src/
    │   ├── controllers/   # Request handlers
    │   ├── models/       # MongoDB models
    │   ├── routes/       # API routes
    │   ├── middleware/   # Express middleware
    │   ├── utils/        # Helper functions (mailer, etc)
    │   └── server.js     # Express server entry point
    ├── package.json
    ├── .env.example      # Backend environment template
    └── .gitignore
```

## Prerequisites

- **Node.js** >= 16.0.0
- **MongoDB** (local or Atlas)
- **npm** >= 8.0.0
- **Git**

## Installation

### Step 1: Clone and Navigate

```bash
cd od-tracking-system/smart-od-system
```

### Step 2: Setup Backend

```bash
cd server

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# See "Environment Setup" section below
nano .env

# Install dependencies
npm install

# Start development server (with auto-reload)
npm run dev
# Or for production: npm start
```

### Step 3: Setup Frontend

```bash
cd ../client

# Copy environment template
cp .env.example .env

# Edit .env (optional - defaults to localhost:5000)
nano .env

# Install dependencies
npm install

# Start development server
npm start
# App will be available at http://localhost:3000
```

## Environment Setup

### Backend (.env)

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB - Local
MONGO_URI=mongodb://localhost:27017/smart_od

# MongoDB - Atlas (Cloud)
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart_od?retryWrites=true&w=majority

# Email (Gmail SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=your-16-char-app-password
FROM_NAME=Smart OD System
FROM_EMAIL=your.email@gmail.com

# Admin Access
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123

# Frontend URL (CORS)
CLIENT_URL=http://localhost:3000

# WebAuthn Configuration
RPID=localhost
# For HTTPS: RPID=yourdomain.com
```

#### Setting Up Gmail Email

1. **Enable 2-Step Verification:**
   - Go to https://myaccount.google.com/security
   - Click "2-Step Verification"
   - Follow the steps

2. **Create App Password:**
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Google will generate a 16-character password
   - Copy this to `EMAIL_PASS` in .env

### Frontend (.env)

```env
# API URL - LocalHost
REACT_APP_API_URL=http://localhost:5000/api

# API URL - Production
# REACT_APP_API_URL=https://yourdomain.com/api

# Debug mode (optional)
REACT_APP_DEBUG=false
```

## MongoDB Setup

### Option A: Local MongoDB

```bash
# Windows (using Chocolatey)
choco install mongodb-community

# macOS
brew install mongodb-community

# Linux (Ubuntu)
sudo apt-get install mongodb

# Start MongoDB
mongod

# Verify connection
mongo mongodb://localhost:27017
```

### Option B: MongoDB Atlas (Cloud)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Add IP address to whitelist: 0.0.0.0/0 (development only)
4. Get connection string
5. Update `MONGO_URI` in backend `.env`

## Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
# Output: [Server] Running on port 5000
# Output: [MongoDB] Connected successfully
```

**Terminal 2 - Frontend:**
```bash
cd client
npm start
# Output: Listening on http://localhost:3000
```

### Production Build

**Backend:**
```bash
cd server
npm install --production
npm start
```

**Frontend:**
```bash
cd client
npm run build
# Creates optimized build in dist/
```

## API Endpoints

### OD Management

```
POST   /api/apply-od              # Submit new OD request
GET    /api/all-ods               # View all ODs (admin)
POST   /api/approve-od            # Approve OD request
```

### Location Tracking

```
GET    /api/track/:token          # Get tracking page info
POST   /api/update-location       # Send location update
GET    /api/location-history/:id  # Get location history
GET    /api/suspicious-activity/:id  # Get suspicious locations
```

### Biometric Authentication

```
POST   /api/webauthn/register/options     # Get registration challenge
POST   /api/webauthn/register/verify      # Register biometric
POST   /api/webauthn/auth/options         # Get authentication challenge
POST   /api/webauthn/auth/verify          # Verify biometric authentication
GET    /api/biometric-history/:id         # Get verification history
```

### Health

```
GET    /api/health                # Server health status
GET    /                          # Server info
```

## Testing the Application

### 1. Apply for OD

1. Open http://localhost:3000
2. Go to "Apply OD" tab
3. Allow location permission when prompted
4. Fill in: Name, Email, Event College
5. Click "Apply for OD"
6. Check email for confirmation ✅

### 2. Admin Approval

1. Go to "Admin" tab
2. Default credentials: admin / admin123
3. View all pending requests
4. Click "Approve" on a request
5. Student receives approval email with tracking link

### 3. Live Tracking

1. Student receives email with tracking link
2. Open tracking link: `http://localhost:3000/track.html?token=<UUID>`
3. Allow location permission
4. Click "Verify Biometric" (optional)
5. See real-time location on map
6. Admin receives emails with location updates

### 4. Dashboard

1. Go to "Dashboard" tab
2. Enter Student ID (from Apply OD response)
3. View location history, biometric attempts, suspicious activity

## Troubleshooting

### MongoDB Connection Error

```
[MongoDB] Connection error: connect ECONNREFUSED 127.0.0.1:27017
```

**Fix:**
- Ensure MongoDB is running: `mongod`
- Check MONGO_URI in .env
- Verify MongoDB installation

### Email Sending Fails

```
[EMAIL ERROR] Error: Invalid login: 535-5.7.8 Username and password not accepted
```

**Fix:**
- Verify EMAIL_USER and EMAIL_PASS
- Check 2FA is enabled
- Verify app password was generated (not regular password)
- Allow "Less secure apps" if not using app password

### CORS Error

```
Access to XMLHttpRequest blocked by CORS policy
```

**Fix:**
- Update CLIENT_URL in backend .env
- Ensure it matches your frontend URL exactly
- Restart backend server

### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::5000
```

**Fix:**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5000
kill -9 <PID>
```

### Geolocation Not Prompting

- Only works on HTTPS (or localhost)
- Check browser geolocation settings
- Enable location permissions for site

## Deployment

### Deploy to Heroku

**Backend:**
```bash
cd server
heroku create smart-od-api
heroku config:set MONGO_URI=mongodb+srv://...
heroku config:set CLIENT_URL=https://yourdomain.com
heroku config:set EMAIL_USER=your-email@gmail.com
heroku config:set EMAIL_PASS=your-app-password
git push heroku main
```

**Frontend:**
```bash
cd client
REACT_APP_API_URL=https://smart-od-api.herokuapp.com/api npm run build
# Deploy dist/ to Vercel, Netlify, or static hosting
```

### Deploy to AWS

See [AWS Deployment Guide](./DEPLOYMENT_AWS.md)

### Deploy to Docker

```bash
# Create Dockerfile for backend
# Create docker-compose.yml
docker-compose up
```

## Performance Optimization

- **Frontend:** Parcel auto-optimizes builds
- **Backend:** Use connection pooling with MongoDB
- **Email:** Queue emails with Bull or similar
- **Caching:** Add Redis for session management

## Security Best Practices

- ✅ Use HTTPS in production
- ✅ Store secrets in .env (never in code)
- ✅ Use strong Admin passwords
- ✅ Implement JWT tokens for API
- ✅ Rate limit API endpoints (done: 120 req/min)
- ✅ Validate all inputs (done: email format, coordinates, etc)
- ✅ Use CORS whitelist (done: CLIENT_URL)
- ✅ Enable helmet.js security headers (done)

## Monitoring & Logging

**Backend Logs:**
```
[Server] Running on port 5000
[MongoDB] Connected successfully
[EMAIL SUCCESS] Confirmation email sent to user@gmail.com
[LOCATION UPDATE] Student: John Doe, Lat: 12.234, Lng: 45.678
[SPOOF ALERT] Student John: suspicious speed 200 km/h
```

## API Response Format

**Success (200-201):**
```json
{
  "message": "OD request created successfully",
  "od": { "_id": "...", "student": "...", ... }
}
```

**Error (4xx-5xx):**
```json
{
  "error": "Descriptive error message",
  "timestamp": "2024-02-27T10:30:00.000Z"
}
```

## Database Schema

### Student
- `name`: String
- `email`: String (unique)
- `classTutorEmail`: String (optional)
- `hodEmail`: String (optional)
- `credentials`: Array (WebAuthn)
- `createdAt`: Date
- `updatedAt`: Date

### ODRequest
- `student`: Reference to Student
- `eventCollege`: String
- `eventCollegeCoords`: { lat, lng }
- `status`: pending | approved | reached
- `token`: UUID (for tracking)
- `expiresAt`: Date
- `lastEmailAt`: Date
- `createdAt`: Date
- `updatedAt`: Date

### LocationLog
- `student`: Reference to Student
- `odRequest`: Reference to ODRequest
- `lat`: Number
- `lng`: Number
- `accuracy`: Number
- `isSuspicious`: Boolean
- `calculatedSpeed`: Number
- `timestamp`: Date

### BiometricLog
- `student`: Reference to Student
- `verificationStatus`: success | failure
- `deviceInfo`: Object
- `timestamp`: Date

## Support

For issues:
1. Check logs in both frontend (browser console) and backend (terminal)
2. Verify .env configuration
3. Ensure MongoDB is running
4. Check CORS origin matches CLIENT_URL
5. Review API response status codes

## License

MIT
