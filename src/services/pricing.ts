import type { BookingDraft, Coupon, PackageTier, PriceBreakdown, Venue, Vendor } from '../types';

export function calculateVendorCost(vendor: Vendor | undefined, guests: number): number {
  if (!vendor) return 0;
  if (vendor.price_unit.toLowerCase().includes('guest')) {
    return vendor.price * Math.max(guests, 1);
  }
  return vendor.price;
}

export function calculatePriceBreakdown(params: {
  draft: Partial<BookingDraft>;
  venues: Venue[];
  packages: PackageTier[];
  vendors: Vendor[];
  coupons: Coupon[];
}): PriceBreakdown {
  const { draft, venues, packages, vendors, coupons } = params;
  const guests = Math.max(Number(draft.guests) || 0, 10);

  const venue = venues.find((v) => v.id === draft.venue_id);
  const pkg = packages.find((p) => p.id === draft.package_id);
  const dec = vendors.find((v) => v.id === draft.decoration_vendor_id);
  const cat = vendors.find((v) => v.id === draft.catering_vendor_id);
  const pho = vendors.find((v) => v.id === draft.photography_vendor_id);
  const dj = vendors.find((v) => v.id === draft.dj_vendor_id);
  const mak = vendors.find((v) => v.id === draft.makeup_vendor_id);
  const pln = vendors.find((v) => v.id === draft.planner_vendor_id);

  const venueTotal = venue?.price_per_day || 0;
  const packageTotal = pkg?.price || 0;
  const decorationTotal = calculateVendorCost(dec, guests);
  const cateringTotal = calculateVendorCost(cat, guests);
  const photographyTotal = calculateVendorCost(pho, guests);
  const djTotal = calculateVendorCost(dj, guests);
  const makeupTotal = calculateVendorCost(mak, guests);
  const plannerTotal = calculateVendorCost(pln, guests);

  const subtotal =
    venueTotal +
    packageTotal +
    decorationTotal +
    cateringTotal +
    photographyTotal +
    djTotal +
    makeupTotal +
    plannerTotal;

  let discount = 0;
  let appliedCoupon: Coupon | null = null;
  const code = (draft.coupon_code || '').trim().toUpperCase();

  if (code) {
    const today = new Date().toISOString().split('T')[0];
    const match = coupons.find(
      (c) =>
        c.code.toUpperCase() === code &&
        c.is_active &&
        c.used_count < c.usage_limit &&
        (!c.valid_until || c.valid_until >= today)
    );
    if (match && subtotal >= match.min_order_amount) {
      appliedCoupon = match;
      if (match.discount_type === 'percent') {
        discount = Math.round(subtotal * (match.discount_value / 100));
        if (match.max_discount && discount > match.max_discount) {
          discount = match.max_discount;
        }
      } else {
        discount = Math.min(match.discount_value, subtotal);
      }
    }
  }

  const taxable = Math.max(subtotal - discount, 0);
  const tax = Math.round(taxable * 0.18); // 18% GST
  const total = taxable + tax;

  return {
    venueTotal,
    packageTotal,
    decorationTotal,
    cateringTotal,
    photographyTotal,
    djTotal,
    makeupTotal,
    plannerTotal,
    subtotal,
    discount,
    tax,
    total,
    appliedCoupon,
  };
}
