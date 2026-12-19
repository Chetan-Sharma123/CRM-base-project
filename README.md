# CRM Blog Platform

Full-stack web application separated into an Express + MongoDB REST API (`backend/`) and a React + Vite SPA (`frontend/`).

## Project Structure

```text
CRM-base-project/
├── backend/          # Express 4 REST API, Mongoose models, JWT auth, Multer uploads
└── frontend/         # React 19 + Vite SPA, React Router, Axios, Bootstrap 5
```

## Features

- **Authentication**: User registration (with profile image upload & verification token), JWT login, forgot/reset password, and change password.
- **Blogs**: Paginated blog feed, read more/less toggle, create/update/delete user blogs with ownership checks.
- **Wishlist**: Save/remove favorite blogs per user.
- **Profile**: View and update user details and profile avatar.
- **Admin Panel**: Role-based dashboard metrics and user management (activate/suspend or delete users).

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally (or a MongoDB Atlas connection string)

## Setup & Run Locally

### 1. Backend (`backend/`)

```powershell
cd backend
npm install
copy .env.example .env
# Update .env with your MongoDB URI, JWT_SECRET, and optional SMTP credentials
npm run dev
```

Backend runs on `http://localhost:5000` by default.

### 2. Frontend (`frontend/`)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend runs on `http://localhost:5173` by default.

## Key API Endpoints (`/api`)

- `GET /api/health` — Health check
- `POST /api/auth/register` | `GET /api/auth/verify/:token` | `POST /api/auth/login` | `GET /api/auth/me`
- `POST /api/auth/forgot-password` | `POST /api/auth/reset-password/:token`
- `GET /api/users/profile` | `PUT /api/users/profile` | `PUT /api/users/change-password`
- `GET /api/blogs?page=1&limit=3` | `GET /api/blogs/my` | `GET /api/blogs/:id` | `POST /api/blogs` | `PUT /api/blogs/:id` | `DELETE /api/blogs/:id`
- `GET /api/wishlist` | `POST /api/wishlist/:blogId` | `DELETE /api/wishlist/:id`
- `GET /api/admin/dashboard` | `GET /api/admin/users` | `PATCH /api/admin/users/:id/status` | `DELETE /api/admin/users/:id`
