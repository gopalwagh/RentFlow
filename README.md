# RentFlow – Rental Management System

A full-stack rental management platform designed to simplify property, tenant, rent, billing, and payment management.

RentFlow helps property owners manage their rental operations through a centralized dashboard with automated billing and WhatsApp notifications.

## Features

- **Room & Tenant Management:** Manage rental rooms, tenant details, occupancy, and room allocations.
- **Automated Billing:** Generate rent and electricity invoices using meter readings and billing periods.
- **Payment Tracking:** Support partial payments, outstanding balances, and payment history.
- **WhatsApp Automation:** Send automated WhatsApp notifications for room allocations, invoice generation, payment confirmations, and due reminders.
- **Authentication:** Google OAuth integration with JWT-based access and refresh token authentication.
- **Dashboard:** Track room occupancy, rental collections, pending payments, and electricity usage.

## Tech Stack

| **Layer** | **Technologies** |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL (Neon) |
| Authentication | Google OAuth, JWT |
| Notifications | Fast2SMS WhatsApp API |
| Hosting | Vercel (Frontend), Render (Backend) |

## Live Demo

- **Frontend:** https://rent-flow-delta.vercel.app/
- **Backend API:** https://rentflow-k2eb.onrender.com/
- **API Documentation:** https://rentflow-k2eb.onrender.com/docs

## Getting Started

### Prerequisites

- Node.js and npm
- Python 3.10+
- PostgreSQL database

### Clone Repository

```bash
git clone YOUR_REPOSITORY_URL
cd RentFlow
```

### Backend Setup

```bash
cd backend

python -m venv venv
```

Activate virtual environment:

```bash
# Windows
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables in your `.env` file.
configure variable from env.example

Start the backend:

```bash
uvicorn app.main:app --reload
```

### Frontend Setup

```bash
cd frontend

npm install
npm run dev
```

## Author
- Gopal Trimbak Wagh

---

If you find this project useful, consider giving it a ⭐.
