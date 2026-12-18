# Smart Travel Nepal — authentication starter

This workspace contains the first authentication slice of the Smart Travel Nepal project described in the proposal: a responsive plain-background frontend, an Express/TypeScript API, and MongoDB user storage. Frontend code and configuration live in `frontend/`; API code lives in `backend/`.

## Requirements

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`, a long random `JWT_SECRET`, and the email settings if you want OTP delivery through Gmail.
2. Install dependencies with `npm install`.
3. Run both the Vite app and API with `npm run dev`.
4. Open `http://localhost:5173`.

The API runs on `http://localhost:4000`. User records are stored in the `smart-travel-nepal` database, even if the database name is omitted from the MongoDB URI. `GET /api/health` reports API and MongoDB connection status and the selected database. Authentication endpoints include `POST /api/auth/register`, `POST /api/auth/verify-otp`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, and `POST /api/auth/reset-password`.

## Preview on a phone with Expo Go

1. Install Expo Go on your phone and connect the phone and computer to the same Wi-Fi network.
2. Install the mobile dependencies once with `npm --prefix frontend/mobile install`.
3. Make sure `backend/.env` contains a working `MONGODB_URI` and `JWT_SECRET`.
4. Run `npm run dev:phone` from the project root. This starts the API and the Expo development server.
5. Open Expo Go and scan the QR code. Keep the phone and computer on the same Wi-Fi; the mobile app uses the Expo LAN host to reach the API on port 4000.

The native Expo app is in `frontend/mobile/`. If your network prevents devices from connecting to your computer, set `EXPO_PUBLIC_API_URL` in `frontend/mobile/.env` to `http://<computer-LAN-IP>:4000/api` and restart Expo. Expo Go and the computer must still be able to reach each other over the network.

## Account behavior

Registration supports Traveler and Travel Agency accounts. Agency accounts are stored with `agencyApprovalStatus: "pending"`. Successful sign-in returns a seven-day JWT; the web UI stores it in browser storage, and the mobile app stores it with SecureStore.

Travel Agency signup includes a required company document (PDF, JPG, or PNG, up to 3 MB). After email OTP verification, the application and document are emailed to `ADMIN_NOTIFICATION_EMAIL` (or `SMTP_USER` if no admin address is set) and added to the web admin approval queue. Pending agencies cannot sign in. Admin approval unlocks the Agency Portal and emails the agency. In local development without SMTP, notifications are logged in the backend terminal.
Verified travel agency applications appear in the web admin dashboard and the pending count refreshes every 30 seconds. Admin approval unlocks agency sign-in and sends an approval email to the agency address using the SMTP settings below. In local development without SMTP, the email is logged in the backend terminal; production requires SMTP configuration. Approved web agencies open the Agency Portal dashboard.

New accounts are created only after a six-digit email OTP is verified. Both registration and password reset use the same `verify-otp` endpoint; the server determines the next action from the stored challenge. Registration verification returns a login JWT. Password-reset verification returns a short-lived bearer token for the password update. OTPs expire after ten minutes and are limited to five verification attempts; resend requests are rate limited. Passwords and OTPs are stored as hashes.

For real email delivery, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `OTP_FROM_EMAIL`, and `ADMIN_NOTIFICATION_EMAIL` in `backend/.env`. For Gmail, use your Gmail address and an App Password (not your normal account password). In local development without SMTP configured, the API returns a development-only OTP to the client and logs it in the backend terminal. Production refuses to send OTPs when email delivery is not configured.
