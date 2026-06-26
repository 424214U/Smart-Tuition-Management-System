# Smart Tuition Management System

A full-stack MERN app with **Teacher**, **Student**, and **Parent** roles.

## Roles & Features

| Role    | Features                                                                 |
|---------|---------------------------------------------------------------------------|
| Teacher | Add students, mark attendance, upload results, mark fee status (Paid/Pending) |
| Student | View own attendance (%, list), view subject-wise results                  |
| Parent  | View child's attendance, results, and fee status                         |

## Tech Stack

- **Frontend:** React, React Router, Tailwind CSS, Vite
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, CORS

---

## Quick Start

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env` (copy from `backend/.env.example`):

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tuition-management
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

Start MongoDB, then:

```bash
npm run dev
# Seed demo data (optional):
npm run seed
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**.

### 3. Demo logins (after `npm run seed` in backend)

| Role   | Email           | Password   |
|--------|-----------------|------------|
| Teacher| teacher@demo.com | teacher123 |
| Student| student@demo.com| student123 |
| Parent | parent@demo.com | parent123  |

---

## Backend URL for deployment

The frontend calls the API using `API_BASE` from `frontend/src/api/config.js`:

- **Development:** `http://localhost:5000` (default)
- **Production:** Set `VITE_API_URL` to your deployed backend URL **before** building.

### Option 1: `.env` in `frontend/`

```env
VITE_API_URL=https://your-backend-api.com
```

Then:

```bash
cd frontend
npm run build
```

### Option 2: Inline when building

```bash
VITE_API_URL=https://your-backend-api.com npm run build
```

The built app in `frontend/dist` will use `https://your-backend-api.com` for all API requests.

---

## Project structure

```
├── backend/
│   ├── models/       # User, Student, Attendance, Result, Fee
│   ├── routes/       # auth, students, attendance, results, fees
│   ├── middleware/   # auth.js (JWT + requireRole)
│   ├── server.js
│   └── seed.js
├── frontend/
│   ├── src/
│   │   ├── api/          # config.js (API_BASE), client.js
│   │   ├── context/      # AuthContext
│   │   ├── components/   # Layout, Card
│   │   └── pages/       # Login, teacher/*, student/*, parent/*
│   └── ...
└── README.md
```

---

## API overview

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST   | /api/auth/login | — | Login, returns `{ token, user }` |
| GET    | /api/auth/me    | ✓ | Current user |
| GET    | /api/students   | Teacher | List students |
| POST   | /api/students   | Teacher | Add student |
| GET    | /api/students/me | Student | Own record |
| GET    | /api/students/my-children | Parent | Children |
| POST   | /api/attendance | Teacher | `{ date, records: [{ studentId, status }] }` |
| GET    | /api/attendance?studentId= | ✓* | *teacher: any; student/parent: own/child |
| POST   | /api/results    | Teacher | `{ studentId, subject, marks }` |
| GET    | /api/results?studentId= | ✓* | Same as attendance |
| POST   | /api/fees       | Teacher | `{ studentId, status, period? }` |
| PUT    | /api/fees/:id   | Teacher | Update status |
| GET    | /api/fees?studentId= | ✓* | Same as attendance |

---

## CORS & JWT

- **CORS** is enabled in `backend/server.js` via `app.use(cors())`.
- **JWT** is in `Authorization: Bearer <token>`. Token is stored in `localStorage` and sent by `frontend/src/api/client.js` via `getAuthHeaders()`.
