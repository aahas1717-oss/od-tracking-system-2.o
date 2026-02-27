# Smart OD System - Complete Setup & Startup Guide

## ✅ System Status: Production Ready

All components are in place and properly configured:
- ✅ Frontend (React + Parcel) with automatic geolocation
- ✅ Backend (Express + MongoDB) with comprehensive validation
- ✅ Email system (Nodemailer) with Gmail SMTP support
- ✅ Admin dashboard with OD management
- ✅ Tracking system with location updates
- ✅ WebAuthn biometric verification
- ✅ Error handling and logging
- ✅ Security (Helmet, CORS, Rate Limiting)

---

## 🚀 Quick Start (5 minutes)

### Prerequisites
- Node.js 14+ installed
- MongoDB running locally OR MongoDB Atlas connection string ready
- (Optional) Gmail account for email notifications

### Step 1: Setup Backend

```bash
cd smart-od-system/server
npm install
```

**Configure environment variables:**
Create/edit `.env` with:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/smart_od
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=your-app-password
FROM_EMAIL=your.email@gmail.com
FROM_NAME=Smart OD System
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
CLIENT_URL=http://localhost:3000
RPID=localhost
NODE_ENV=development
```

**Start server:**
```bash
npm run dev
```

✅ Expected output:
```
[Server] Running on port 5000
[MongoDB] Connected successfully
[CORS] Allowed origin: http://localhost:3000
[EMAIL] Transporter is ready (or warning if email not configured)
```

### Step 2: Setup Frontend

Open **new terminal**:
```bash
cd smart-od-system/client
npm install
```

**Configure environment variables:**
Create/edit `.env` with:
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_DEBUG=false
```

**Start frontend:**
```bash
npm start
```

✅ Expected output:
```
Parcel 2.9.3 started in 1.23s
Server running at http://localhost:3000
```

### Step 3: Verify System

1. Open http://localhost:3000 in browser
2. Click "Apply OD" tab
3. Allow location permission when prompted
4. Status should show: "✅ Location captured (latitude, longitude)"
5. Fill the form and click "Apply for OD"
6. You should see: "✅ OD applied successfully! OD ID: [id]"

---

## 📋 Environment Setup Details

### MongoDB Options

**Option A: Local MongoDB**
```bash
# Install MongoDB Community Edition
# Then run:
mongod
```

In `.env`:
```
MONGO_URI=mongodb://localhost:27017/smart_od
```

**Option B: MongoDB Atlas (Cloud)**
1. Create free account: https://www.mongodb.com/cloud/atlas
2. Create cluster and user
3. Get connection string
4. In `.env`:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart_od
```

### Email Setup (Gmail)

**For Gmail with 2-Factor Authentication:**

1. Go to https://myaccount.google.com/security
2. Enable "2-Step Verification"
3. Go to https://myaccount.google.com/apppasswords
4. Select "Mail" and "Windows Computer" (or your device)
5. Copy the 16-character app password
6. In `.env`:
```
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx
```

**Testing email:**
The system sends emails when:
- Student submits OD application
- Admin approves OD request
- Location updates are sent to tutor/HOD

---

## 🔍 Troubleshooting

### "MongoDB connection error"
- **Verify MongoDB is running:**
  ```bash
  mongo --eval "db.adminCommand('ping')"
  # Should output: { "ok" : 1 }
  ```
- **Check MONGO_URI in .env**
- **For Atlas:** Ensure IP address is whitelisted in Atlas dashboard

### "Cannot GET /api/..."
- Frontend can't reach backend
- Check `REACT_APP_API_URL` in client/.env
- Verify backend is running: `curl http://localhost:5000/api/health`
- Check CORS: backend should log `[CORS] Allowed origin: http://localhost:3000`

### "Email warning but no error"
- Email not configured (optional)
- System works fine without email
- To enable: Set EMAIL_USER and EMAIL_PASS in server/.env

### "Location permission denied"
1. Click address bar → Site Settings
2. Location → Allow
3. Refresh page

### "Admin login fails"
- Default credentials: `admin` / `admin123`
- Check ADMIN_USERNAME and ADMIN_PASSWORD in server/.env
- Restart server after changing

### "Port already in use"
```bash
# Find process using port 5000
lsof -i :5000

# Or for Windows PowerShell:
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess

# Kill process:
kill -9 <PID>
```

---

## 📊 System Architecture

```
smart-od-system/
├── server/                      # Express + MongoDB backend
│   ├── server.js                # Main server file
│   ├── controllers/
│   │   ├── odController.js      # OD apply/approve logic
│   │   ├── trackingController.js # Location tracking
│   │   └── webauthnController.js # Biometric auth
│   ├── models/
│   │   ├── Student.js
│   │   ├── ODRequest.js
│   │   ├── LocationLog.js
│   │   └── BiometricLog.js
│   ├── routes/
│   │   ├── odRoutes.js
│   │   ├── trackingRoutes.js
│   │   └── webauthnRoutes.js
│   ├── middleware/
│   │   └── errorHandler.js     # Centralized errors
│   ├── utils/
│   │   └── mailer.js           # Email sending
│   └── .env                     # Environment config
│
└── client/                      # React + Parcel frontend
    ├── src/
    │   ├── App.js              # Main app
    │   ├── index.js            # Entry point
    │   ├── index.html          # HTML template
    │   ├── track.html          # Tracking page
    │   ├── pages/
    │   │   ├── ApplyOD.js       # OD application form
    │   │   ├── Admin.js         # Admin dashboard
    │   │   ├── Dashboard.js     # Analytics dashboard
    │   │   └── Track.js         # Live tracking
    │   └── services/
    │       └── api.js           # API client
    └── .env                     # Frontend config
```

---

## 🔌 API Endpoints

### OD Management
- `POST /api/apply-od` - Submit OD request
- `GET /api/all-ods` - Get all OD requests (admin)
- `POST /api/approve-od` - Approve OD request (admin)

### Tracking
- `GET /api/track/:token` - Get OD info for tracking
- `POST /api/update-location` - Update student location
- `GET /api/location-history/:studentId` - Get location history
- `GET /api/suspicious-activity/:studentId` - Get suspicious activities

### Biometric
- `POST /api/webauthn/register/options` - Start biometric registration
- `POST /api/webauthn/register/verify` - Verify biometric registration
- `POST /api/webauthn/auth/options` - Start biometric authentication
- `POST /api/webauthn/auth/verify` - Verify biometric authentication

### Health
- `GET /api/health` - Server health check

---

## 🧪 Testing the Full Flow

### Test 1: Apply OD
```bash
curl -X POST http://localhost:5000/api/apply-od \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "eventCollege": "St. Xavier College",
    "eventLat": 12.9156,
    "eventLng": 77.5898,
    "classTutorEmail": "tutor@example.com",
    "hodEmail": "hod@example.com"
  }'
```

Expected: 201 with `{"message": "OD request created successfully", "od": {...}}`

### Test 2: Approve OD
```bash
curl -X POST http://localhost:5000/api/approve-od \
  -H "Content-Type: application/json" \
  -d '{
    "odId": "507f1f77bcf86cd799439011",
    "adminUser": "admin",
    "adminPass": "admin123"
  }'
```

Expected: 200 with `{"message": "OD approved", "token": "..."}`

### Test 3: Health Check
```bash
curl http://localhost:5000/api/health
```

Expected: `{"status": "ok", "mongodb": "connected"}`

---

## 📈 Performance Expectations

| Operation | Expected Time |
|-----------|----------------|
| Apply OD | < 1 second |
| Admin Approval | < 2 seconds |
| Location Update | < 3 seconds |
| Dashboard Load | < 2 seconds |
| Email Send | < 5 seconds (async) |

---

## 🔐 Security Features

✅ **Implemented:**
- Helmet.js security headers
- CORS origin restriction (configured for CLIENT_URL)
- Rate limiting (120 requests/minute per IP)
- Input validation on all endpoints
- Email format validation
- Coordinate range validation (-90/90 lat, -180/180 lng)
- Admin credential verification
- Token-based tracking access
- GPS spoof detection (speed > 150 km/h)

---

## 📦 Production Deployment

### For Heroku/Railway/Render:
```bash
# Create .env with:
MONGO_URI=mongodb+srv://...
PORT=5000
CLIENT_URL=https://yourdomain.com
EMAIL_USER=xxx
EMAIL_PASS=xxx
RPID=yourdomain.com
```

### For Docker:
Dockerfile is ready (see docker-compose.yml)
```bash
docker-compose up
```

### For AWS/Azure:
1. Configure MongoDB Atlas
2. Set environment variables in platform
3. Deploy backend to container service
4. Deploy frontend to S3/CDN
5. Update CLIENT_URL in backend

---

## 📞 Support

**Common Issues:**
- See Troubleshooting section above
- Check browser console for errors (F12)
- Check server logs for [ERROR], [EMAIL ERROR], [MongoDB] messages

**Logs to Check:**
```
Server: [Server], [MongoDB], [EMAIL], [CORS], [ERROR]
Frontend: [API], Position update, Server update response
```

**Debug Mode:**
Set in client/.env:
```
REACT_APP_DEBUG=true
```

---

## ✨ Features Implemented

✅ **Automatic Geolocation**
- Browser permission request on page load
- High-accuracy location capture
- Status messages (captured/denied/timeout/unavailable)
- Form submission blocked if location unavailable

✅ **OD Management**
- Student applies with auto-captured location
- Admin approves/rejects requests
- Approval generates 24-hour tracking token
- Email notifications on apply/approve

✅ **Live Tracking**
- Real-time location updates (every 1-10 seconds)
- Distance calculation to event location
- Campus radius detection (200m)
- GPS spoof detection (speed > 150 km/h)

✅ **Biometric Verification**
- WebAuthn registration (fingerprint/FaceID/Windows Hello)
- Authentication on tracking page
- Biometric attempt logging

✅ **Admin Dashboard**
- View all pending OD requests
- Approve/reject with email notification
- Location history viewer
- Suspicious activity logs

---

**Version:** 1.0.0  
**Last Updated:** February 2026  
**Status:** ✅ Production Ready
