# Smart OD Server

Architecture & Purpose
- Node.js + Express API to support live OD tracking.
- Uses MongoDB (Mongoose) for persistence.
- Sends emails via Nodemailer (SMTP).

Key behaviors:
- Secure, validated token-based tracking link (UUID).
- Stores LocationLog entries for each update.
- Calculates distance using Haversine and marks OD as `reached` when within 200m.
- Throttles notification emails to tutor/HOD to once per 10 minutes or on status change.

Environment: copy `.env.example` to `.env` and fill values (Gmail example provided).

Run (development):

```
cd server
npm install
npm run dev
```

Production notes:
- Use HTTPS for client and server in production (Let's Encrypt, reverse proxy).
- Use MongoDB Atlas for hosted DB or secure managed instance.
- Use SMTP credentials in secrets manager; do not commit `.env`.

Future enhancements (competition-ready ideas):
- Anti-GPS spoof detection (compare OS-level GPS with network-based location).
- Face verification on tracking start to prevent misuse.
- Admin analytics dashboard (heatmap, delivery metrics, alerts).
- Audit logging and tamper-evidence for all location events.

