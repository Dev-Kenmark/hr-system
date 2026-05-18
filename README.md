# HR Management System

A comprehensive HR recruitment pipeline management system built with **Next.js 14 + TypeScript + Supabase**, featuring a stunning glassmorphism UI.

## Features

### Dashboard
- Real-time stats (total applicants, hired today, pipeline stages)
- Applicant pipeline bar chart (per status)
- Business unit client request monitoring with progress bars
- Recent applicants table

### Applicant Pipeline
Full hiring pipeline with tabbed stages:
1. **Inquiring** — Inquiry form + register applicants
2. **For Reference** — Reference pool
3. **For Endorsement** — Endorse to specific client (with position selection)
4. **For Interview** — Mark Qualified / Not Qualified
5. **For Requirements** — 10-item requirements checklist
6. **For Hiring** — Set final date hired + position
7. **Hired** — Successfully hired list
8. **Forfeited** — Dropped applicants with reason log

Every stage has a **Forfeit** button that pops a modal for reason selection.

### Business Units
- Create/Edit/Delete business units (clients) with location
- Add multiple positions per unit (with + icon)
- Create staffing requests per position with needed vs hired tracking
- Expandable cards showing positions and request progress

### HR Registry
- Full HR staff management
- Photo upload via **file drag-drop** or **live webcam capture**
- Active/inactive status
- Linked to applicants (HR in-charge per applicant)

---

## Setup Guide

### 1. Clone and Install

```bash
git clone <repo>
cd hr-management-system
npm install
```

### 2. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Go to **SQL Editor** → paste contents of `supabase/schema.sql` → Run

### 3. Create Storage Bucket

1. In Supabase → **Storage** → New Bucket
2. Name: `hr-files`
3. Make it **Public**

### 4. Environment Variables

```bash
cp .env.example .env.local
```

Fill in your values:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

Find these in Supabase → **Project Settings** → **API**

### 5. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

### Option A: Vercel CLI

```bash
npm i -g vercel
vercel
```

### Option B: Vercel Dashboard

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → Import Project
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | Supabase (PostgreSQL) |
| Storage | Supabase Storage |
| Styling | Tailwind CSS + Custom CSS |
| Design | Glassmorphism + Dark Theme |
| Icons | Lucide React |
| Fonts | Outfit + DM Mono |
| Deployment | Vercel |

---

## Database Schema Overview

```
business_units         — clients with location
positions              — positions per business unit  
client_requests        — staffing slots (needed vs hired)
hr_users               — HR staff registry
applicants             — full applicant records with status
applicant_requirements — 10-item requirements checklist
applicant_hiring       — final hire date and position
forfeit_logs           — forfeit reasons per applicant
status_logs            — full status change history
```

---

## Notes for Production

- Tighten Supabase RLS policies (currently open for development)
- Add authentication (Supabase Auth recommended)
- Enable CORS for your Vercel domain in Supabase settings
- Consider adding email notifications for status changes
