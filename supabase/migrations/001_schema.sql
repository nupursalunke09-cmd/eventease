-- ============================================================
-- EventEase — Complete Supabase Database Schema & RLS Policies
-- Luxury Event Management & Booking Platform
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  city TEXT DEFAULT 'Mumbai',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'organizer', 'admin')),
  company_name TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Security helper functions (SECURITY DEFINER avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_organizer_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('organizer', 'admin')
  );
$$;

-- Automatically create a profile row on signup.
-- Always assign 'customer' role; never trust client metadata for privilege elevation.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-admins from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can change user roles.';
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ============================================================
-- 2. CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'Sparkles',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. PACKAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (name IN ('Basic', 'Standard', 'Premium', 'Luxury')),
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  guest_limit INT NOT NULL DEFAULT 100 CHECK (guest_limit > 0),
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  included_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 4. VENUES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  capacity INT NOT NULL CHECK (capacity > 0),
  price_per_day NUMERIC(12, 2) NOT NULL CHECK (price_per_day >= 0),
  description TEXT NOT NULL DEFAULT '',
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT NOT NULL DEFAULT '',
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 5. VENDORS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('decorator', 'caterer', 'photographer', 'dj', 'makeup_artist', 'event_planner')),
  city TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  price_unit TEXT NOT NULL DEFAULT 'per event',
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  review_count INT NOT NULL DEFAULT 0,
  bio TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  portfolio_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  specialties JSONB NOT NULL DEFAULT '[]'::jsonb,
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 6. EVENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  event_date DATE,
  base_price NUMERIC(12, 2) NOT NULL CHECK (base_price >= 0),
  max_guests INT NOT NULL DEFAULT 200 CHECK (max_guests > 0),
  booked_count INT NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL DEFAULT '',
  gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating NUMERIC(2, 1) NOT NULL DEFAULT 4.9,
  review_count INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'sold_out', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 7. COUPONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  max_discount NUMERIC(12, 2),
  usage_limit INT NOT NULL DEFAULT 100,
  used_count INT NOT NULL DEFAULT 0,
  valid_until DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 8. BOOKINGS (with double-booking prevention)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
  decoration_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  catering_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  photography_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  dj_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  makeup_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  planner_vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  event_date DATE NOT NULL,
  guests INT NOT NULL CHECK (guests >= 10),
  event_title TEXT NOT NULL DEFAULT '',
  coupon_code TEXT,
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  special_requests TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CRITICAL: Prevent double-booking of the same venue on the same date for active bookings
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_venue_date
  ON public.bookings (venue_id, event_date)
  WHERE venue_id IS NOT NULL AND status IN ('pending', 'confirmed', 'completed');

-- Recalculate booking total server-side to prevent price tampering
CREATE OR REPLACE FUNCTION public.calculate_booking_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_subtotal NUMERIC(12, 2) := 0;
  v_venue_price NUMERIC(12, 2) := 0;
  v_pkg_price NUMERIC(12, 2) := 0;
  v_vendor_sum NUMERIC(12, 2) := 0;
  v_discount NUMERIC(12, 2) := 0;
  v_coupon public.coupons%ROWTYPE;
BEGIN
  IF NEW.venue_id IS NOT NULL THEN
    SELECT COALESCE(price_per_day, 0) INTO v_venue_price FROM public.venues WHERE id = NEW.venue_id;
  END IF;

  IF NEW.package_id IS NOT NULL THEN
    SELECT COALESCE(price, 0) INTO v_pkg_price FROM public.packages WHERE id = NEW.package_id;
  END IF;

  -- Sum optional selected vendors (catering scales gently with guest count above 100)
  SELECT COALESCE(SUM(
    CASE
      WHEN id = NEW.catering_vendor_id AND price_unit ILIKE '%guest%' THEN price * NEW.guests
      ELSE price
    END
  ), 0)
  INTO v_vendor_sum
  FROM public.vendors
  WHERE id IN (
    NEW.decoration_vendor_id,
    NEW.catering_vendor_id,
    NEW.photography_vendor_id,
    NEW.dj_vendor_id,
    NEW.makeup_vendor_id,
    NEW.planner_vendor_id
  );

  v_subtotal := v_venue_price + v_pkg_price + v_vendor_sum;

  -- Validate coupon if provided
  IF NEW.coupon_code IS NOT NULL AND length(trim(NEW.coupon_code)) > 0 THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = upper(trim(NEW.coupon_code))
      AND is_active = TRUE
      AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
      AND used_count < usage_limit
    LIMIT 1;

    IF FOUND AND v_subtotal >= v_coupon.min_order_amount THEN
      IF v_coupon.discount_type = 'percent' THEN
        v_discount := ROUND(v_subtotal * (v_coupon.discount_value / 100.0), 2);
        IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
          v_discount := v_coupon.max_discount;
        END IF;
      ELSE
        v_discount := LEAST(v_coupon.discount_value, v_subtotal);
      END IF;
    ELSE
      v_discount := 0;
    END IF;
  END IF;

  NEW.subtotal := v_subtotal;
  NEW.discount_amount := v_discount;
  NEW.tax_amount := ROUND((v_subtotal - v_discount) * 0.18, 2); -- 18% GST
  NEW.total_amount := (v_subtotal - v_discount) + NEW.tax_amount;
  NEW.updated_at := NOW();

  -- Non-admins cannot self-mark bookings as paid or confirmed on INSERT
  IF TG_OP = 'INSERT' AND NOT public.is_admin() THEN
    NEW.payment_status := 'unpaid';
    NEW.status := 'pending';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_calculate_booking_totals ON public.bookings;
CREATE TRIGGER trg_calculate_booking_totals
  BEFORE INSERT OR UPDATE OF venue_id, package_id, decoration_vendor_id, catering_vendor_id, photography_vendor_id, dj_vendor_id, makeup_vendor_id, planner_vendor_id, guests, coupon_code
  ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.calculate_booking_totals();

-- ============================================================
-- 9. PAYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded')),
  payment_method TEXT DEFAULT 'razorpay',
  invoice_number TEXT UNIQUE,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 10. REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT '',
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 11. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system' CHECK (type IN ('booking', 'payment', 'system', 'promo')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 12. WISHLISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, event_id)
);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- CATEGORIES
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (TRUE);
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- PACKAGES
CREATE POLICY "packages_public_read" ON public.packages FOR SELECT USING (TRUE);
CREATE POLICY "packages_admin_write" ON public.packages FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- VENUES
CREATE POLICY "venues_public_read" ON public.venues FOR SELECT USING (TRUE);
CREATE POLICY "venues_admin_write" ON public.venues FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- VENDORS
CREATE POLICY "vendors_public_read" ON public.vendors FOR SELECT USING (TRUE);
CREATE POLICY "vendors_admin_write" ON public.vendors FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- EVENTS
CREATE POLICY "events_public_read" ON public.events FOR SELECT
  USING (status = 'published' OR organizer_id = auth.uid() OR public.is_admin());
CREATE POLICY "events_organizer_insert" ON public.events FOR INSERT
  WITH CHECK (public.is_organizer_or_admin() AND (organizer_id = auth.uid() OR public.is_admin()));
CREATE POLICY "events_organizer_update" ON public.events FOR UPDATE
  USING (organizer_id = auth.uid() OR public.is_admin())
  WITH CHECK (organizer_id = auth.uid() OR public.is_admin());
CREATE POLICY "events_organizer_delete" ON public.events FOR DELETE
  USING (organizer_id = auth.uid() OR public.is_admin());

-- COUPONS
CREATE POLICY "coupons_public_read_active" ON public.coupons FOR SELECT
  USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "coupons_admin_write" ON public.coupons FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- BOOKINGS
CREATE POLICY "bookings_select_policy" ON public.bookings FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = bookings.event_id AND e.organizer_id = auth.uid())
  );
CREATE POLICY "bookings_insert_own" ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "bookings_update_policy" ON public.bookings FOR UPDATE
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = bookings.event_id AND e.organizer_id = auth.uid())
  );
CREATE POLICY "bookings_delete_admin" ON public.bookings FOR DELETE
  USING (public.is_admin());

-- PAYMENTS (mutations performed exclusively by service_role Edge Functions)
CREATE POLICY "payments_select_own_or_admin" ON public.payments FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "payments_admin_manage" ON public.payments FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- REVIEWS
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT
  USING (is_approved = TRUE OR user_id = auth.uid() OR public.is_admin());
CREATE POLICY "reviews_insert_own" ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_update_own_or_admin" ON public.reviews FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "reviews_delete_own_or_admin" ON public.reviews FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- NOTIFICATIONS
CREATE POLICY "notifications_own_read" ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "notifications_own_update" ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "notifications_admin_insert" ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- WISHLISTS
CREATE POLICY "wishlists_own_all" ON public.wishlists FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-images', 'event-images', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "event_images_public_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'event-images');
CREATE POLICY "event_images_organizer_upload" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'event-images' AND public.is_organizer_or_admin());
CREATE POLICY "event_images_organizer_delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'event-images' AND public.is_organizer_or_admin());

CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');
CREATE POLICY "avatars_user_upload" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "avatars_user_update" ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
