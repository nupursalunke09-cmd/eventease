# EventEase — Luxury Event Management & Bespoke Booking

A full-stack luxury event management and booking platform built with **React + TypeScript**, **Tailwind CSS**, and **Supabase** (Database, Auth, Storage, and Edge Functions for Razorpay test-mode payments).

![EventEase Hero](public/images/hero-gala.jpg)

## Features

- **Luxury Design System** — Navy blue (`#0B1B34`), champagne gold (`#C9A45C`), warm ivory/beige (`#F7F3EC`), Cormorant Garamond + Plus Jakarta Sans typography, smooth Framer Motion transitions, and full mobile responsiveness.
- **9 Event Categories** — Wedding, Birthday, Engagement, Anniversary, Corporate Events, Concerts, College Festivals, Baby Shower, and Private Parties.
- **Event Discovery & Details** — Search, category filters, city filter, budget slider, sorting, image gallery, venue info, highlights, wishlist toggle, and client reviews.
- **Multi-Step Event Booking** — Category, date (with double-booking prevention), venue, guests, package (`Basic`, `Standard`, `Premium`, `Luxury`), optional vendors (`Decoration`, `Catering`, `Photography`, `DJ`, `Makeup`, `Event Planner`), coupons (`EASE10`, `LUXURY25K`, `WEDDING15`), dynamic live price calculation with 18% GST, and Zod validation.
- **Razorpay Test-Mode Payment & PDF Invoices** — Server-side order creation & HMAC-SHA256 verification via Supabase Edge Functions, plus instant downloadable PDF tax invoices (`jsPDF`).
- **Role-Based Dashboards** — Protected dashboards for **Customer**, **Organizer** (event CRUD + image upload to Supabase Storage), and **Admin** (KPIs, Recharts analytics, full CRUD for bookings, events, users/roles, packages, venues, vendors, payments, reviews, and coupons).
- **12-Table Supabase Schema + RLS** — `profiles`, `events`, `categories`, `bookings`, `packages`, `venues`, `vendors`, `payments`, `reviews`, `coupons`, `notifications`, and `wishlists` with Row Level Security policies and double-booking unique index.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, Zod, jsPDF
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Edge Functions), Razorpay Test Mode

## Quick Start (Preview Mode)

```bash
npm install
npm run dev
```

Visit `http://localhost:5173`. Demo Preview accounts (Password: `EventEase@123`):
- **Customer:** `aarav@eventease.in`
- **Organizer:** `ananya@eventease.in`
- **Admin:** `admin@eventease.in`

## Connect Live Supabase

See [SETUP.md](./SETUP.md) for instructions on running `supabase/migrations/001_schema.sql`, `supabase/seed.sql`, setting `.env` variables, and deploying the Razorpay Edge Functions.
