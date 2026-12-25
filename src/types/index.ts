export type UserRole = 'customer' | 'organizer' | 'admin';

export type VendorRole =
  | 'decorator'
  | 'caterer'
  | 'photographer'
  | 'dj'
  | 'makeup_artist'
  | 'event_planner';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';
export type EventStatus = 'published' | 'draft' | 'sold_out' | 'archived';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  avatar_url: string;
  role: UserRole;
  company_name?: string;
  bio?: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
}

export interface PackageTier {
  id: string;
  name: 'Basic' | 'Standard' | 'Premium' | 'Luxury';
  slug: string;
  tagline: string;
  price: number;
  guest_limit: number;
  features: string[];
  included_services: string[];
  is_popular: boolean;
  sort_order: number;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  address: string;
  capacity: number;
  price_per_day: number;
  description: string;
  amenities: string[];
  image_url: string;
  rating: number;
  is_available: boolean;
}

export interface Vendor {
  id: string;
  name: string;
  role: VendorRole;
  city: string;
  price: number;
  price_unit: string;
  rating: number;
  review_count: number;
  bio: string;
  image_url: string;
  specialties: string[];
  phone: string;
  email: string;
  is_available: boolean;
}

export interface EventItem {
  id: string;
  organizer_id?: string | null;
  category_id: string;
  venue_id?: string | null;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  city: string;
  location: string;
  event_date: string | null;
  base_price: number;
  max_guests: number;
  booked_count: number;
  image_url: string;
  gallery_images: string[];
  highlights: string[];
  rating: number;
  review_count: number;
  is_featured: boolean;
  status: EventStatus;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount?: number | null;
  usage_limit: number;
  used_count: number;
  valid_until: string | null;
  is_active: boolean;
}

export interface Booking {
  id: string;
  booking_code: string;
  user_id: string;
  event_id?: string | null;
  category_id?: string | null;
  venue_id?: string | null;
  package_id?: string | null;
  decoration_vendor_id?: string | null;
  catering_vendor_id?: string | null;
  photography_vendor_id?: string | null;
  dj_vendor_id?: string | null;
  makeup_vendor_id?: string | null;
  planner_vendor_id?: string | null;
  event_date: string;
  guests: number;
  event_title: string;
  coupon_code?: string | null;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  special_requests?: string;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  user_id: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string | null;
  razorpay_signature?: string | null;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  payment_method: string;
  invoice_number?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  event_id?: string | null;
  vendor_id?: string | null;
  booking_id?: string | null;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'system' | 'promo';
  is_read: boolean;
  link?: string;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  event_id: string;
  created_at: string;
}

export interface BookingDraft {
  event_id?: string | null;
  event_title: string;
  category_id: string;
  venue_id: string;
  package_id: string;
  event_date: string;
  guests: number;
  decoration_vendor_id: string;
  catering_vendor_id: string;
  photography_vendor_id: string;
  dj_vendor_id: string;
  makeup_vendor_id: string;
  planner_vendor_id: string;
  coupon_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  special_requests: string;
}

export interface PriceBreakdown {
  venueTotal: number;
  packageTotal: number;
  decorationTotal: number;
  cateringTotal: number;
  photographyTotal: number;
  djTotal: number;
  makeupTotal: number;
  plannerTotal: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  appliedCoupon?: Coupon | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
