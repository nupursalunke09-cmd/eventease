import {
  DEMO_PROFILES,
  SEED_BOOKINGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_EVENTS,
  SEED_NOTIFICATIONS,
  SEED_PACKAGES,
  SEED_PAYMENTS,
  SEED_REVIEWS,
  SEED_VENDORS,
  SEED_VENUES,
  SEED_WISHLISTS,
} from '../data/seedData';
import type {
  AppNotification,
  Booking,
  Category,
  Coupon,
  EventItem,
  PackageTier,
  PaymentRecord,
  Profile,
  Review,
  Venue,
  Vendor,
  WishlistItem,
} from '../types';

export interface LocalDB {
  profiles: Profile[];
  passwords: Record<string, string>;
  categories: Category[];
  packages: PackageTier[];
  venues: Venue[];
  vendors: Vendor[];
  events: EventItem[];
  coupons: Coupon[];
  bookings: Booking[];
  payments: PaymentRecord[];
  reviews: Review[];
  notifications: AppNotification[];
  wishlists: WishlistItem[];
}

const DB_KEY = 'eventease_preview_db_v1';
const SESSION_KEY = 'eventease_preview_session_v1';

function createInitialDB(): LocalDB {
  return {
    profiles: DEMO_PROFILES,
    passwords: {
      'aarav@eventease.in': 'EventEase@123',
      'ananya@eventease.in': 'EventEase@123',
      'admin@eventease.in': 'EventEase@123',
      'ishita@example.com': 'EventEase@123',
      'rohan@example.com': 'EventEase@123',
    },
    categories: SEED_CATEGORIES,
    packages: SEED_PACKAGES,
    venues: SEED_VENUES,
    vendors: SEED_VENDORS,
    events: SEED_EVENTS,
    coupons: SEED_COUPONS,
    bookings: SEED_BOOKINGS,
    payments: SEED_PAYMENTS,
    reviews: SEED_REVIEWS,
    notifications: SEED_NOTIFICATIONS,
    wishlists: SEED_WISHLISTS,
  };
}

export function loadLocalDB(): LocalDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const initial = createInitialDB();
      localStorage.setItem(DB_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as LocalDB;
    if (!parsed.categories?.length || !parsed.packages?.length) {
      const initial = createInitialDB();
      localStorage.setItem(DB_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return createInitialDB();
  }
}

export function saveLocalDB(db: LocalDB): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function getLocalSessionUserId(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function setLocalSessionUserId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(SESSION_KEY, userId);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function resetLocalDB(): LocalDB {
  const initial = createInitialDB();
  saveLocalDB(initial);
  return initial;
}
