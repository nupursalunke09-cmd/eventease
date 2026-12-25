import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AppNotification,
  Booking,
  BookingDraft,
  BookingStatus,
  Category,
  Coupon,
  EventItem,
  PackageTier,
  PaymentRecord,
  Profile,
  Review,
  UserRole,
  Venue,
  Vendor,
  WishlistItem,
} from '../types';
import { generateCode, slugify, uid } from '../utils/format';
import { calculatePriceBreakdown } from './pricing';
import {
  getLocalSessionUserId,
  loadLocalDB,
  saveLocalDB,
  setLocalSessionUserId,
} from './storage';

const notifyListeners = new Set<() => void>();
export function subscribeDataChanges(cb: () => void): () => void {
  notifyListeners.add(cb);
  return () => notifyListeners.delete(cb);
}
function emitChange(): void {
  notifyListeners.forEach((cb) => cb());
}

function assertNoDoubleBookingLocal(
  bookings: Booking[],
  venueId: string | null | undefined,
  eventDate: string,
  excludeBookingId?: string
): void {
  if (!venueId || !eventDate) return;
  const conflict = bookings.find(
    (b) =>
      b.id !== excludeBookingId &&
      b.venue_id === venueId &&
      b.event_date === eventDate &&
      b.status !== 'cancelled'
  );
  if (conflict) {
    throw new Error(
      `This venue is already reserved on ${eventDate} (Booking ${conflict.booking_code}). Please choose another date or venue.`
    );
  }
}

export const api = {
  // ---------------- AUTH ----------------
  async getCurrentProfile(): Promise<Profile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userData.user.id)
        .single();
      if (error || !data) return null;
      return data as Profile;
    }
    const id = getLocalSessionUserId();
    if (!id) return null;
    const db = loadLocalDB();
    return db.profiles.find((p) => p.id === id) || null;
  },

  async signUp(params: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    city?: string;
  }): Promise<Profile> {
    const email = params.email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: params.password,
        options: {
          data: { full_name: params.fullName.trim(), phone: params.phone.trim() },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Account created. Please check your email to verify.');
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profile) return profile as Profile;
      return {
        id: data.user.id,
        full_name: params.fullName.trim(),
        email,
        phone: params.phone.trim(),
        city: params.city || 'Mumbai',
        avatar_url: '',
        role: 'customer',
        created_at: new Date().toISOString(),
      };
    }

    const db = loadLocalDB();
    if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }
    const newProfile: Profile = {
      id: uid('user'),
      full_name: params.fullName.trim(),
      email,
      phone: params.phone.trim(),
      city: params.city || 'Mumbai',
      avatar_url: '',
      role: 'customer', // Always default to customer for security
      created_at: new Date().toISOString(),
    };
    db.profiles.unshift(newProfile);
    db.passwords[email] = params.password;
    db.notifications.unshift({
      id: uid('notif'),
      user_id: newProfile.id,
      title: 'Welcome to EventEase',
      message: 'Explore curated luxury venues, packages, and enjoy 10% off your first booking with code EASE10.',
      type: 'promo',
      is_read: false,
      link: '/events',
      created_at: new Date().toISOString(),
    });
    saveLocalDB(db);
    setLocalSessionUserId(newProfile.id);
    emitChange();
    return newProfile;
  },

  async signIn(emailInput: string, password: string): Promise<Profile> {
    const email = emailInput.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      const { data: profile, error: pErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (pErr || !profile) throw new Error('Unable to load user profile.');
      return profile as Profile;
    }

    const db = loadLocalDB();
    const profile = db.profiles.find((p) => p.email.toLowerCase() === email);
    if (!profile) {
      throw new Error('No account found with that email address.');
    }
    if (db.passwords[email] !== password) {
      throw new Error('Incorrect password. Please try again.');
    }
    setLocalSessionUserId(profile.id);
    emitChange();
    return profile;
  },

  async signOut(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      return;
    }
    setLocalSessionUserId(null);
    emitChange();
  },

  async resetPassword(emailInput: string): Promise<string> {
    const email = emailInput.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw new Error(error.message);
      return 'Password reset link sent to your email address.';
    }
    const db = loadLocalDB();
    const exists = db.profiles.some((p) => p.email.toLowerCase() === email);
    if (!exists) {
      // Friendly non-enumerating style message in preview mode
      throw new Error('We could not find a preview account with that email. Try aarav@eventease.in.');
    }
    return 'Preview Mode: A password reset link would be dispatched to your inbox in Live Supabase mode.';
  },

  async updateProfile(id: string, patch: Partial<Profile>): Promise<Profile> {
    // Strip role from self-update payload
    const { role: _ignored, id: _id, created_at: _c, ...safePatch } = patch;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update(safePatch)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Profile;
    }
    const db = loadLocalDB();
    const idx = db.profiles.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Profile not found');
    db.profiles[idx] = { ...db.profiles[idx], ...safePatch };
    saveLocalDB(db);
    emitChange();
    return db.profiles[idx];
  },

  async updateUserRole(userId: string, role: UserRole): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Profile;
    }
    const db = loadLocalDB();
    const idx = db.profiles.findIndex((p) => p.id === userId);
    if (idx === -1) throw new Error('User not found');
    db.profiles[idx] = { ...db.profiles[idx], role };
    saveLocalDB(db);
    emitChange();
    return db.profiles[idx];
  },

  async getAllProfiles(): Promise<Profile[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []) as Profile[];
    }
    return [...loadLocalDB().profiles];
  },

  // ---------------- CATALOG READS ----------------
  async getCatalog(): Promise<{
    categories: Category[];
    packages: PackageTier[];
    venues: Venue[];
    vendors: Vendor[];
    events: EventItem[];
    coupons: Coupon[];
    reviews: Review[];
  }> {
    if (isSupabaseConfigured && supabase) {
      const [cats, pkgs, vens, vends, evts, cpns, revs] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('packages').select('*').order('sort_order'),
        supabase.from('venues').select('*').order('name'),
        supabase.from('vendors').select('*').order('rating', { ascending: false }),
        supabase.from('events').select('*').order('created_at', { ascending: false }),
        supabase.from('coupons').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      ]);
      return {
        categories: (cats.data || []) as Category[],
        packages: (pkgs.data || []) as PackageTier[],
        venues: (vens.data || []) as Venue[],
        vendors: (vends.data || []) as Vendor[],
        events: (evts.data || []) as EventItem[],
        coupons: (cpns.data || []) as Coupon[],
        reviews: (revs.data || []) as Review[],
      };
    }
    const db = loadLocalDB();
    return {
      categories: db.categories,
      packages: db.packages,
      venues: db.venues,
      vendors: db.vendors,
      events: db.events,
      coupons: db.coupons,
      reviews: db.reviews,
    };
  },

  // ---------------- EVENTS ----------------
  async saveEvent(input: Partial<EventItem> & { title: string; category_id: string; city: string; base_price: number }): Promise<EventItem> {
    const slug = input.slug || `${slugify(input.title)}-${Math.floor(100 + Math.random() * 900)}`;
    if (isSupabaseConfigured && supabase) {
      if (input.id) {
        const { id, created_at: _c, ...rest } = input;
        const { data, error } = await supabase
          .from('events')
          .update({ ...rest, slug })
          .eq('id', id)
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        emitChange();
        return data as EventItem;
      }
      const { data, error } = await supabase
        .from('events')
        .insert({
          ...input,
          slug,
          status: input.status || 'published',
          gallery_images: input.gallery_images?.length ? input.gallery_images : input.image_url ? [input.image_url] : [],
          highlights: input.highlights || [],
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as EventItem;
    }

    const db = loadLocalDB();
    if (input.id) {
      const idx = db.events.findIndex((e) => e.id === input.id);
      if (idx === -1) throw new Error('Event not found');
      db.events[idx] = { ...db.events[idx], ...input };
      saveLocalDB(db);
      emitChange();
      return db.events[idx];
    }
    const created: EventItem = {
      id: uid('evt'),
      organizer_id: input.organizer_id || null,
      category_id: input.category_id,
      venue_id: input.venue_id || null,
      title: input.title,
      slug,
      short_description: input.short_description || input.description?.slice(0, 140) || '',
      description: input.description || '',
      city: input.city,
      location: input.location || input.city,
      event_date: input.event_date || null,
      base_price: Number(input.base_price) || 0,
      max_guests: Number(input.max_guests) || 200,
      booked_count: 0,
      image_url: input.image_url || '/images/hero-gala.jpg',
      gallery_images: input.gallery_images?.length ? input.gallery_images : [input.image_url || '/images/hero-gala.jpg'],
      highlights: input.highlights?.length ? input.highlights : ['Dedicated Planner', 'Luxury Styling', 'Guest Concierge'],
      rating: 4.9,
      review_count: 0,
      is_featured: Boolean(input.is_featured),
      status: input.status || 'published',
      created_at: new Date().toISOString(),
    };
    db.events.unshift(created);
    saveLocalDB(db);
    emitChange();
    return created;
  },

  async deleteEvent(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw new Error(error.message);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.events = db.events.filter((e) => e.id !== id);
    saveLocalDB(db);
    emitChange();
  },

  async uploadEventImage(file: File): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from('event-images').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('event-images').getPublicUrl(path);
      return data.publicUrl;
    }
    // Convert image to data URL for instant local preview storage
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read uploaded image.'));
      reader.readAsDataURL(file);
    });
  },

  // ---------------- PACKAGES / VENUES / VENDORS / COUPONS ----------------
  async savePackage(pkg: PackageTier): Promise<PackageTier> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('packages').upsert(pkg).select('*').single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as PackageTier;
    }
    const db = loadLocalDB();
    const idx = db.packages.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) db.packages[idx] = pkg;
    else db.packages.push(pkg);
    saveLocalDB(db);
    emitChange();
    return pkg;
  },

  async saveVenue(venue: Partial<Venue> & { name: string; city: string; price_per_day: number }): Promise<Venue> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('venues').upsert(venue).select('*').single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Venue;
    }
    const db = loadLocalDB();
    if (venue.id) {
      const idx = db.venues.findIndex((v) => v.id === venue.id);
      if (idx >= 0) {
        db.venues[idx] = { ...db.venues[idx], ...venue };
        saveLocalDB(db);
        emitChange();
        return db.venues[idx];
      }
    }
    const created: Venue = {
      id: uid('venue'),
      name: venue.name,
      city: venue.city,
      address: venue.address || venue.city,
      capacity: Number(venue.capacity) || 200,
      price_per_day: Number(venue.price_per_day),
      description: venue.description || '',
      amenities: venue.amenities || ['Valet Parking', 'Audio Suite'],
      image_url: venue.image_url || '/images/hero-gala.jpg',
      rating: venue.rating || 4.8,
      is_available: venue.is_available ?? true,
    };
    db.venues.unshift(created);
    saveLocalDB(db);
    emitChange();
    return created;
  },

  async deleteVenue(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('venues').delete().eq('id', id);
      if (error) throw new Error(error.message);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.venues = db.venues.filter((v) => v.id !== id);
    saveLocalDB(db);
    emitChange();
  },

  async saveVendor(vendor: Partial<Vendor> & { name: string; role: Vendor['role']; city: string; price: number }): Promise<Vendor> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('vendors').upsert(vendor).select('*').single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Vendor;
    }
    const db = loadLocalDB();
    if (vendor.id) {
      const idx = db.vendors.findIndex((v) => v.id === vendor.id);
      if (idx >= 0) {
        db.vendors[idx] = { ...db.vendors[idx], ...vendor };
        saveLocalDB(db);
        emitChange();
        return db.vendors[idx];
      }
    }
    const created: Vendor = {
      id: uid('vendor'),
      name: vendor.name,
      role: vendor.role,
      city: vendor.city,
      price: Number(vendor.price),
      price_unit: vendor.price_unit || 'per event',
      rating: vendor.rating || 4.8,
      review_count: vendor.review_count || 0,
      bio: vendor.bio || '',
      image_url: vendor.image_url || '/images/wedding-royal.jpg',
      specialties: vendor.specialties || [],
      phone: vendor.phone || '',
      email: vendor.email || '',
      is_available: vendor.is_available ?? true,
    };
    db.vendors.unshift(created);
    saveLocalDB(db);
    emitChange();
    return created;
  },

  async deleteVendor(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('vendors').delete().eq('id', id);
      if (error) throw new Error(error.message);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.vendors = db.vendors.filter((v) => v.id !== id);
    saveLocalDB(db);
    emitChange();
  },

  async saveCoupon(coupon: Partial<Coupon> & { code: string; discount_type: 'percent' | 'fixed'; discount_value: number }): Promise<Coupon> {
    const cleanCode = coupon.code.trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('coupons')
        .upsert({ ...coupon, code: cleanCode })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Coupon;
    }
    const db = loadLocalDB();
    if (coupon.id) {
      const idx = db.coupons.findIndex((c) => c.id === coupon.id);
      if (idx >= 0) {
        db.coupons[idx] = { ...db.coupons[idx], ...coupon, code: cleanCode };
        saveLocalDB(db);
        emitChange();
        return db.coupons[idx];
      }
    }
    if (db.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      throw new Error(`Coupon code ${cleanCode} already exists.`);
    }
    const created: Coupon = {
      id: uid('cpn'),
      code: cleanCode,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: Number(coupon.discount_value),
      min_order_amount: Number(coupon.min_order_amount) || 0,
      max_discount: coupon.max_discount ?? null,
      usage_limit: Number(coupon.usage_limit) || 100,
      used_count: 0,
      valid_until: coupon.valid_until || null,
      is_active: coupon.is_active ?? true,
    };
    db.coupons.unshift(created);
    saveLocalDB(db);
    emitChange();
    return created;
  },

  async deleteCoupon(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('coupons').delete().eq('id', id);
      if (error) throw new Error(error.message);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.coupons = db.coupons.filter((c) => c.id !== id);
    saveLocalDB(db);
    emitChange();
  },

  // ---------------- BOOKINGS ----------------
  async getBookings(scope?: { userId?: string; organizerId?: string }): Promise<Booking[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('bookings').select('*').order('created_at', { ascending: false });
      if (scope?.userId) query = query.eq('user_id', scope.userId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data || []) as Booking[];
    }
    const db = loadLocalDB();
    if (scope?.userId) {
      return db.bookings.filter((b) => b.user_id === scope.userId);
    }
    if (scope?.organizerId) {
      const orgEventIds = new Set(db.events.filter((e) => e.organizer_id === scope.organizerId).map((e) => e.id));
      return db.bookings.filter((b) => (b.event_id && orgEventIds.has(b.event_id)) || !b.event_id);
    }
    return [...db.bookings];
  },

  async getReservedDatesForVenue(venueId: string): Promise<string[]> {
    if (!venueId) return [];
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('bookings')
        .select('event_date')
        .eq('venue_id', venueId)
        .in('status', ['pending', 'confirmed', 'completed']);
      return (data || []).map((r: { event_date: string }) => r.event_date);
    }
    return loadLocalDB()
      .bookings.filter((b) => b.venue_id === venueId && b.status !== 'cancelled')
      .map((b) => b.event_date);
  },

  async createBooking(userId: string, draft: BookingDraft): Promise<Booking> {
    const bookingCode = generateCode('EE');
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          booking_code: bookingCode,
          user_id: userId,
          event_id: draft.event_id || null,
          category_id: draft.category_id || null,
          venue_id: draft.venue_id || null,
          package_id: draft.package_id || null,
          decoration_vendor_id: draft.decoration_vendor_id || null,
          catering_vendor_id: draft.catering_vendor_id || null,
          photography_vendor_id: draft.photography_vendor_id || null,
          dj_vendor_id: draft.dj_vendor_id || null,
          makeup_vendor_id: draft.makeup_vendor_id || null,
          planner_vendor_id: draft.planner_vendor_id || null,
          event_date: draft.event_date,
          guests: draft.guests,
          event_title: draft.event_title,
          coupon_code: draft.coupon_code || null,
          customer_name: draft.customer_name,
          customer_email: draft.customer_email,
          customer_phone: draft.customer_phone,
          special_requests: draft.special_requests || '',
        })
        .select('*')
        .single();
      if (error) {
        if (error.message.includes('idx_bookings_unique_venue_date') || error.code === '23505') {
          throw new Error('This venue is already reserved on your selected date. Please pick another date or venue.');
        }
        throw new Error(error.message);
      }
      emitChange();
      return data as Booking;
    }

    const db = loadLocalDB();
    assertNoDoubleBookingLocal(db.bookings, draft.venue_id, draft.event_date);

    const breakdown = calculatePriceBreakdown({
      draft,
      venues: db.venues,
      packages: db.packages,
      vendors: db.vendors,
      coupons: db.coupons,
    });

    const booking: Booking = {
      id: uid('bkg'),
      booking_code: bookingCode,
      user_id: userId,
      event_id: draft.event_id || null,
      category_id: draft.category_id || null,
      venue_id: draft.venue_id || null,
      package_id: draft.package_id || null,
      decoration_vendor_id: draft.decoration_vendor_id || null,
      catering_vendor_id: draft.catering_vendor_id || null,
      photography_vendor_id: draft.photography_vendor_id || null,
      dj_vendor_id: draft.dj_vendor_id || null,
      makeup_vendor_id: draft.makeup_vendor_id || null,
      planner_vendor_id: draft.planner_vendor_id || null,
      event_date: draft.event_date,
      guests: draft.guests,
      event_title: draft.event_title || 'Bespoke Event Celebration',
      coupon_code: breakdown.appliedCoupon?.code || null,
      subtotal: breakdown.subtotal,
      discount_amount: breakdown.discount,
      tax_amount: breakdown.tax,
      total_amount: breakdown.total,
      status: 'pending',
      payment_status: 'unpaid',
      customer_name: draft.customer_name,
      customer_email: draft.customer_email,
      customer_phone: draft.customer_phone,
      special_requests: draft.special_requests,
      created_at: new Date().toISOString(),
    };

    if (breakdown.appliedCoupon) {
      const cIdx = db.coupons.findIndex((c) => c.id === breakdown.appliedCoupon!.id);
      if (cIdx >= 0) db.coupons[cIdx].used_count += 1;
    }

    if (draft.event_id) {
      const eIdx = db.events.findIndex((e) => e.id === draft.event_id);
      if (eIdx >= 0) db.events[eIdx].booked_count += 1;
    }

    db.bookings.unshift(booking);
    db.notifications.unshift({
      id: uid('notif'),
      user_id: userId,
      title: 'Booking Reservation Created',
      message: `${booking.event_title} (${booking.booking_code}) is reserved. Complete payment to lock your date.`,
      type: 'booking',
      is_read: false,
      link: '/dashboard/customer',
      created_at: new Date().toISOString(),
    });
    saveLocalDB(db);
    emitChange();
    return booking;
  },

  async updateBookingStatus(bookingId: string, status: BookingStatus): Promise<Booking> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Booking;
    }
    const db = loadLocalDB();
    const idx = db.bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');
    db.bookings[idx].status = status;
    if (status === 'cancelled' && db.bookings[idx].payment_status === 'paid') {
      db.bookings[idx].payment_status = 'refunded';
      const pIdx = db.payments.findIndex((p) => p.booking_id === bookingId);
      if (pIdx >= 0) db.payments[pIdx].status = 'refunded';
    }
    db.notifications.unshift({
      id: uid('notif'),
      user_id: db.bookings[idx].user_id,
      title: `Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your booking ${db.bookings[idx].booking_code} status is now ${status}.`,
      type: 'booking',
      is_read: false,
      link: '/dashboard/customer',
      created_at: new Date().toISOString(),
    });
    saveLocalDB(db);
    emitChange();
    return db.bookings[idx];
  },

  // ---------------- PAYMENTS (Razorpay Test Mode) ----------------
  async getPayments(userId?: string): Promise<PaymentRecord[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('payments').select('*').order('created_at', { ascending: false });
      if (userId) query = query.eq('user_id', userId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data || []) as PaymentRecord[];
    }
    const db = loadLocalDB();
    return userId ? db.payments.filter((p) => p.user_id === userId) : [...db.payments];
  },

  async createRazorpayOrder(booking: Booking): Promise<{ order_id: string; amount: number; currency: string; key_id?: string }> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
        body: { booking_id: booking.id },
      });
      if (error) throw new Error(error.message || 'Unable to create Razorpay order.');
      return data;
    }
    const db = loadLocalDB();
    const orderId = `order_EE${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
    const payment: PaymentRecord = {
      id: uid('pay'),
      booking_id: booking.id,
      user_id: booking.user_id,
      razorpay_order_id: orderId,
      amount: booking.total_amount,
      currency: 'INR',
      status: 'created',
      payment_method: 'razorpay',
      created_at: new Date().toISOString(),
    };
    db.payments.unshift(payment);
    const bIdx = db.bookings.findIndex((b) => b.id === booking.id);
    if (bIdx >= 0) db.bookings[bIdx].payment_status = 'pending';
    saveLocalDB(db);
    emitChange();
    return { order_id: orderId, amount: Math.round(booking.total_amount * 100), currency: 'INR' };
  },

  async verifyRazorpayPayment(payload: {
    booking_id: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    methodLabel?: string;
  }): Promise<{ verified: boolean; invoice_number: string; payment?: PaymentRecord }> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
        body: payload,
      });
      if (error) throw new Error(error.message || 'Payment verification failed.');
      emitChange();
      return data;
    }
    // Simulated verification step for Preview Mode
    const db = loadLocalDB();
    const pIdx = db.payments.findIndex(
      (p) => p.razorpay_order_id === payload.razorpay_order_id && p.booking_id === payload.booking_id
    );
    const invoiceNumber = generateCode('INV-EE');
    if (pIdx >= 0) {
      db.payments[pIdx] = {
        ...db.payments[pIdx],
        razorpay_payment_id: payload.razorpay_payment_id,
        razorpay_signature: payload.razorpay_signature,
        payment_method: payload.methodLabel || 'razorpay',
        status: 'captured',
        invoice_number: invoiceNumber,
        verified_at: new Date().toISOString(),
      };
    }
    const bIdx = db.bookings.findIndex((b) => b.id === payload.booking_id);
    if (bIdx >= 0) {
      db.bookings[bIdx].status = 'confirmed';
      db.bookings[bIdx].payment_status = 'paid';
      db.notifications.unshift({
        id: uid('notif'),
        user_id: db.bookings[bIdx].user_id,
        title: 'Payment Verified & Booking Confirmed',
        message: `Razorpay test payment (${payload.razorpay_payment_id}) verified. Invoice ${invoiceNumber} is ready to download.`,
        type: 'payment',
        is_read: false,
        link: '/dashboard/customer',
        created_at: new Date().toISOString(),
      });
    }
    saveLocalDB(db);
    emitChange();
    return {
      verified: true,
      invoice_number: invoiceNumber,
      payment: pIdx >= 0 ? db.payments[pIdx] : undefined,
    };
  },

  // ---------------- WISHLISTS ----------------
  async getWishlist(userId: string): Promise<WishlistItem[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('wishlists').select('*').eq('user_id', userId);
      return (data || []) as WishlistItem[];
    }
    return loadLocalDB().wishlists.filter((w) => w.user_id === userId);
  },

  async toggleWishlist(userId: string, eventId: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { data: existing } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', userId)
        .eq('event_id', eventId)
        .maybeSingle();
      if (existing) {
        await supabase.from('wishlists').delete().eq('id', existing.id);
        emitChange();
        return false;
      }
      await supabase.from('wishlists').insert({ user_id: userId, event_id: eventId });
      emitChange();
      return true;
    }
    const db = loadLocalDB();
    const idx = db.wishlists.findIndex((w) => w.user_id === userId && w.event_id === eventId);
    if (idx >= 0) {
      db.wishlists.splice(idx, 1);
      saveLocalDB(db);
      emitChange();
      return false;
    }
    db.wishlists.unshift({ id: uid('wish'), user_id: userId, event_id: eventId, created_at: new Date().toISOString() });
    saveLocalDB(db);
    emitChange();
    return true;
  },

  // ---------------- REVIEWS ----------------
  async addReview(input: {
    user_id: string;
    event_id?: string | null;
    vendor_id?: string | null;
    author_name: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<Review> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('reviews')
        .insert({ ...input, is_approved: true })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      emitChange();
      return data as Review;
    }
    const db = loadLocalDB();
    const review: Review = {
      id: uid('rev'),
      user_id: input.user_id,
      event_id: input.event_id || null,
      vendor_id: input.vendor_id || null,
      author_name: input.author_name,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      is_approved: true,
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    saveLocalDB(db);
    emitChange();
    return review;
  },

  async toggleReviewApproval(reviewId: string, isApproved: boolean): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('reviews').update({ is_approved: isApproved }).eq('id', reviewId);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    const idx = db.reviews.findIndex((r) => r.id === reviewId);
    if (idx >= 0) db.reviews[idx].is_approved = isApproved;
    saveLocalDB(db);
    emitChange();
  },

  async deleteReview(reviewId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('reviews').delete().eq('id', reviewId);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.reviews = db.reviews.filter((r) => r.id !== reviewId);
    saveLocalDB(db);
    emitChange();
  },

  // ---------------- NOTIFICATIONS ----------------
  async getNotifications(userId: string): Promise<AppNotification[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      return (data || []) as AppNotification[];
    }
    return loadLocalDB().notifications.filter((n) => n.user_id === userId);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
      emitChange();
      return;
    }
    const db = loadLocalDB();
    db.notifications = db.notifications.map((n) => (n.user_id === userId ? { ...n, is_read: true } : n));
    saveLocalDB(db);
    emitChange();
  },
};
