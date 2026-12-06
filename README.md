# Smart Travel Nepal — authentication starter

This workspace contains the first authentication slice of the Smart Travel Nepal project described in the proposal: a responsive plain-background frontend, an Express/TypeScript API, and MongoDB user storage. Frontend code and configuration live in `frontend/`; API code lives in `backend/`.

## Requirements

- Node.js 20 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Install dependencies with `npm install`.
3. Run both the Vite app and API with `npm run dev`.
4. Open `http://localhost:5173`.

The API runs on `http://localhost:4000`. `GET /api/health` reports API and MongoDB connection status. Authentication endpoints are `POST /api/auth/register` and `POST /api/auth/login`.

## Account behavior

Registration supports Traveler and Travel Agency accounts. Agency accounts are stored with `agencyApprovalStatus: "pending"`, matching the proposal's agency approval workflow. Passwords are hashed with bcrypt before storage. Successful sign-in returns a seven-day JWT; the UI stores it in session storage unless Remember Me is selected.

This is an authentication foundation, not yet the complete traveler mobile app or agency/admin dashboards. Password reset, email verification, agency approval tools, and role-protected pages are later workflow items.
