# Smart OD System - End-to-End Test Flow

## Prerequisites
- Both servers running (backend on :5000, frontend on :3000)
- MongoDB running
- Email configured in .env (or will see email warnings in logs)

## Test Scenario: Complete OD Flow

### ✅ Step 1: Student Applies for OD (Location Auto-Captured)

**Frontend Action:**
1. Open http://localhost:3000
2. Click "Apply OD" tab
3. Page automatically requests location permission
4. Status changes to: "✅ Location captured (12.345678, 45.678901)"

**Form Fields to Fill:**
- Full Name: *John Doe*
- Email Address: *student@example.com*
- Class Tutor Email: *tutor@example.com*
- HOD Email: *hod@example.com*
- Event College Name: *St. Xavier's College*

**Click "Apply for OD"**

**Expected Responses:**
✅ Frontend: "OD applied successfully! OD ID: 507f1f77bcf86cd799439011"
✅ Backend: "[EMAIL SUCCESS] Confirmation email sent to student@example.com"
✅ Email: Student receives confirmation email

---

### ✅ Step 2: Admin Approves OD

**Admin Action:**
1. Open http://localhost:3000
2. Click "Admin" tab
3. Default credentials: admin / admin123
4. Click "Refresh" to load all OD requests
5. Table shows: John Doe, student@example.com, St. Xavier's College, Pending

**View OD Details:**
- Student Name: John Doe
- Email: student@example.com
- Event: St. Xavier's College
- Status: ⏳ Pending
- Created: 2024-02-27

**Click "Approve" button**

**Expected Responses:**
✅ Frontend: "✅ OD approved successfully! Token: a1b2c3d4-e5f6-7890-abcd-ef1234567890"
✅ Backend: "[EMAIL SUCCESS] Approval email sent to student@example.com"
✅ Email: Student receives approval email with tracking link

---

### ✅ Step 3: Student Opens Tracking Link

**Tracking Link Format:**
```
http://localhost:3000/track.html?token=a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**On Page Load:**
1. Location auto-requests permission
2. Map shows event college location (previously captured location)
3. Student's current location marked with blue pin

**Tracking Status:**
- Student Name: John Doe
- Event: St. Xavier's College
- Live Coordinates Update every 1-10 seconds
- Distance to Event: decreases as you move
- Status Badge: 
  - 🟢 Inside Campus Radius (within 200m)
  - 🔴 Outside Campus Radius (>200m)

---

### ✅ Step 4: Biometric Verification (Optional)

**On Tracking Page:**
- Click "🔐 Verify Biometric" button
- Browser prompts for fingerprint/FaceID/Windows Hello
- If successful: "✓ Biometric Verified" (green badge)
- If failed: "⚠️ Biometric verification failed - tracking stopped"

---

### ✅ Step 5: Location Updates Trigger Emails

**Every 15 Minutes OR on Status Change:**
- Backend sends location update email to tutor/HOD
- Email includes:
  - Student Name: John Doe
  - Event: St. Xavier's College
  - Current Coordinates: 12.345678, 45.678901
  - Distance to Event: 150.5 meters
  - Status: Inside/Outside Campus
  - Google Maps clickable link

---

### ✅ Step 6: GPS Spoof Detection

**How to Test:**
1. Simulate rapid location changes (>150 km/h speed)
2. Between consecutive updates, calculate: speed = distance / time
3. If speed > 150 km/h: Flag as suspicious

**Alert Email:**
- ⚠️ [SUSPICIOUS ACTIVITY] label in subject
- Red banner in email body
- Contains: "Calculated speed: 200.5 km/h exceeds 150 km/h threshold"

---

### ✅ Step 7: Admin Dashboard - View History

**Dashboard Tab - Location History:**
1. Enter Student ID: 507f1f77bcf86cd799439011
2. Click "Fetch History"
3. View statistics:
   - Location Records: 45
   - Time Inside Campus: 12 mins
   - Distance Travelled: 5.2 km
   - Suspicious Records: 0

**Tabs Available:**
- 📍 Location History (all locations with status)
- 🔐 Biometric History (verification attempts)
- ⚠️ Suspicious Activity (speed violations)

---

## Quick Test Checklist

### Frontend
- [ ] Location auto-captures on ApplyOD page
- [ ] Status shows "✅ Location captured" or "❌ Denied"
- [ ] Apply button disabled if location not captured
- [ ] Email validation shows errors for invalid emails
- [ ] Admin can view and approve OD requests
- [ ] Admin dashboard loads location history
- [ ] Dashboard tabs work (Location/Biometric/Suspicious)
- [ ] Tracking page shows map with live location
- [ ] Biometric button triggers browser prompt

### Backend
- [ ] `POST /api/apply-od` returns 201 with OD ID
- [ ] `POST /api/approve-od` generates token
- [ ] `GET /api/track/:token` returns OD info
- [ ] `POST /api/update-location` saves locations
- [ ] Emails send with proper HTML formatting
- [ ] Email throttled (max 1 per 15 minutes unless status change)
- [ ] GPS spoof detection flags high-speed movements
- [ ] Error responses return proper status codes

### Database
- [ ] Student created on first OD apply
- [ ] ODRequest saved with coordinates
- [ ] LocationLog entries saved with GPS updates
- [ ] BiometricLog entries recorded on verification
- [ ] No duplicate data on re-submissions

### Email
- [ ] Confirmation email: "OD Application Submitted"
- [ ] Approval email: "OD Request Approved"
- [ ] Location update emails: "OD Student Location Update"
- [ ] All emails contain proper branding and links
- [ ] No email sending errors in console

---

## Expected Console Logs

### Server Logs (Should See)
```
[Server] Running on port 5000
[MongoDB] Connected successfully
[CORS] Allowed origin: http://localhost:3000
[EMAIL] Transporter is ready

[EMAIL SUCCESS] Confirmation email sent to student@example.com
[LOCATION UPDATE] Student: John Doe, Lat: 12.345, Lng: 45.678, Distance: 150.5m, Inside: true
[EMAIL SUCCESS] Approval email sent to student@example.com
[SPOOF ALERT] Student John Doe: suspicious speed 200 km/h
```

### Frontend Logs (Browser Console)
```
[API] Using API_BASE: http://localhost:5000/api
Position update { lat: 12.345, lng: 45.678, accuracy: 25 }
Server update response { message: "Location saved", distance: 150.5, insideRadius: true }
WebAuthn assertion: {...}
```

---

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| Location not capturing | Check browser geolocation permissions |
| Email not sending | Verify EMAIL_USER/EMAIL_PASS in .env, check 2FA |
| Tracking link 404 | Verify token format in URL |
| Admin refresh shows empty | Check ADMIN_USERNAME/PASSWORD |
| Map not loading | Ensure CORS allows frontend origin |
| Biometric fails | Requires HTTPS (except localhost) |

---

## Performance Expectations

- **Apply OD:** < 1 second
- **Admin Approval:** < 2 seconds
- **Location Update:** < 3 seconds
- **Dashboard Load:** < 2 seconds
- **Email Send:** < 5 seconds (async)

---

## Notes

- Default admin credentials: `admin` / `admin123`
- Location accuracy: ±10-50 meters (device dependent)
- Tracking token valid for: 24 hours
- Email throttle: Max 1 email per 15 minutes per OD
- Spoof alert threshold: 150 km/h
- Campus radius: 200 meters
