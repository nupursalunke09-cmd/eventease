# EventEase — Setup & Supabase Connection Guide

## 1. Local Preview Mode (Zero Config)
EventEase runs immediately out of the box with a complete, realistic seeded dataset persisted in browser `localStorage`:
```bash
npm install
npm run dev
```
In Preview Mode you can explore every page, filter events, create bookings with real double-booking checks, simulate Razorpay test-mode checkout & HMAC-style verification receipts, download PDF invoices, and switch between Customer, Organizer, and Admin dashboards.

**Demo Preview Accounts** (available on the Login page):
- **Customer**: `aarav@eventease.in` / `EventEase@123`
- **Organizer**: `ananya@eventease.in` / `EventEase@123`
- **Admin**: `admin@eventease.in` / `EventEase@123`

## 2. Connect Live Supabase Backend
1. Create a new project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run:
   - [`supabase/migrations/001_schema.sql`](./supabase/migrations/001_schema.sql) (creates all 12 tables, triggers, double-booking unique index, storage buckets, and Row Level Security policies)
   - [`supabase/seed.sql`](./supabase/seed.sql) (seeds all 9 categories, 4 packages, 8 venues, 10 vendors, 10 events, and 3 coupons)
3. Copy `.env.example` to `.env` and fill in your project keys:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   VITE_RAZORPAY_KEY_ID=rzp_test_XXXXXXXXXXXXXX
   ```
4. Deploy the Razorpay Edge Functions using the Supabase CLI:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=your_secret
   supabase functions deploy create-razorpay-order
   supabase functions deploy verify-razorpay-payment
   ```
5. To promote a user to `admin` or `organizer`, run in SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
6. Restart `npm run dev` — EventEase will automatically detect Supabase credentials and switch to Live Supabase mode!
