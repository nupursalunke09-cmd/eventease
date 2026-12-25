import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { z } from 'zod';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';
import SectionHeading from '../components/SectionHeading';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import { calculatePriceBreakdown, calculateVendorCost } from '../services/pricing';
import type {
  Booking,
  BookingDraft,
  Category,
  Coupon,
  EventItem,
  PackageTier,
  PaymentRecord,
  Venue,
  Vendor,
} from '../types';
import { formatDate, formatINR, futureDateOffset } from '../utils/format';
import { downloadBookingInvoice } from '../utils/invoice';

const STEPS = [
  { id: 1, title: 'Event & Venue' },
  { id: 2, title: 'Package' },
  { id: 3, title: 'Services' },
  { id: 4, title: 'Your Details' },
  { id: 5, title: 'Confirm' },
];

const contactSchema = z.object({
  customer_name: z.string().min(2, 'Please enter your full name'),
  customer_email: z.string().email('Please enter a valid email address'),
  customer_phone: z.string().min(8, 'Please enter a valid phone number'),
});

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reservedDates, setReservedDates] = useState<string[]>([]);
  const [couponInput, setCouponInput] = useState('');

  const [draft, setDraft] = useState<BookingDraft>({
    event_id: searchParams.get('eventId') || null,
    event_title: '',
    category_id: '',
    venue_id: '',
    package_id: '',
    event_date: futureDateOffset(35),
    guests: 120,
    decoration_vendor_id: '',
    catering_vendor_id: '',
    photography_vendor_id: '',
    dj_vendor_id: '',
    makeup_vendor_id: '',
    planner_vendor_id: '',
    coupon_code: '',
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: user?.phone || '',
    special_requests: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [verifiedPayment, setVerifiedPayment] = useState<PaymentRecord | null>(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  // Sync user profile into draft
  useEffect(() => {
    if (user) {
      setDraft((prev) => ({
        ...prev,
        customer_name: prev.customer_name || user.full_name,
        customer_email: prev.customer_email || user.email,
        customer_phone: prev.customer_phone || user.phone,
      }));
    }
  }, [user]);

  // Load catalog & apply query params
  useEffect(() => {
    const load = async () => {
      const cat = await api.getCatalog();
      setCategories(cat.categories);
      setPackages(cat.packages);
      setVenues(cat.venues.filter((v) => v.is_available));
      setVendors(cat.vendors.filter((v) => v.is_available));
      setEvents(cat.events);
      setCoupons(cat.coupons);

      const evId = searchParams.get('eventId');
      const pkgId = searchParams.get('packageId');
      const vRole = searchParams.get('vendorRole');
      const vId = searchParams.get('vendorId');

      setDraft((prev) => {
        const next = { ...prev };
        if (!next.category_id && cat.categories[0]) next.category_id = cat.categories[0].id;
        if (!next.package_id && cat.packages[2]) next.package_id = cat.packages[2].id;
        if (pkgId && cat.packages.some((p) => p.id === pkgId)) next.package_id = pkgId;
        if (evId) {
          const ev = cat.events.find((e) => e.id === evId);
          if (ev) {
            next.event_id = ev.id;
            next.event_title = ev.title;
            next.category_id = ev.category_id;
            if (ev.venue_id) next.venue_id = ev.venue_id;
            if (ev.event_date) next.event_date = ev.event_date;
          }
        }
        if (vRole && vId) {
          if (vRole === 'decorator') next.decoration_vendor_id = vId;
          if (vRole === 'caterer') next.catering_vendor_id = vId;
          if (vRole === 'photographer') next.photography_vendor_id = vId;
          if (vRole === 'dj') next.dj_vendor_id = vId;
          if (vRole === 'makeup_artist') next.makeup_vendor_id = vId;
          if (vRole === 'event_planner') next.planner_vendor_id = vId;
        }
        if (!next.venue_id && cat.venues[0]) next.venue_id = cat.venues[0].id;
        return next;
      });
    };
    load();
    return subscribeDataChanges(load);
  }, [searchParams]);

  // Check reserved dates for double-booking prevention
  useEffect(() => {
    if (!draft.venue_id) {
      setReservedDates([]);
      return;
    }
    api.getReservedDatesForVenue(draft.venue_id).then(setReservedDates);
  }, [draft.venue_id]);

  const dateConflict = Boolean(draft.venue_id && draft.event_date && reservedDates.includes(draft.event_date));
  const selectedVenue = venues.find((v) => v.id === draft.venue_id);
  const selectedPkg = packages.find((p) => p.id === draft.package_id);
  const selectedCategory = categories.find((c) => c.id === draft.category_id);

  const breakdown = useMemo(
    () => calculatePriceBreakdown({ draft, venues, packages, vendors, coupons }),
    [draft, venues, packages, vendors, coupons]
  );

  const vendorsByRole = useMemo(() => {
    return {
      decorator: vendors.filter((v) => v.role === 'decorator'),
      caterer: vendors.filter((v) => v.role === 'caterer'),
      photographer: vendors.filter((v) => v.role === 'photographer'),
      dj: vendors.filter((v) => v.role === 'dj'),
      makeup_artist: vendors.filter((v) => v.role === 'makeup_artist'),
      event_planner: vendors.filter((v) => v.role === 'event_planner'),
    };
  }, [vendors]);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setDraft((d) => ({ ...d, coupon_code: '' }));
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.is_active);
    if (!found) {
      toast.error('Invalid coupon', 'Try EASE10, LUXURY25K, or WEDDING15.');
      return;
    }
    if (breakdown.subtotal < found.min_order_amount) {
      toast.error(
        'Minimum not met',
        `${found.code} requires a minimum subtotal of ${formatINR(found.min_order_amount)}.`
      );
      return;
    }
    setDraft((d) => ({ ...d, coupon_code: found.code }));
    toast.success(`Coupon ${found.code} applied!`, found.description);
  };

  const validateStep = (current: number): boolean => {
    if (current === 1) {
      if (!draft.category_id) {
        toast.error('Select a category', 'Please choose an event category.');
        return false;
      }
      if (!draft.event_date) {
        toast.error('Select a date', 'Please pick your preferred event date.');
        return false;
      }
      const today = new Date().toISOString().split('T')[0];
      if (draft.event_date < today) {
        toast.error('Past date selected', 'Please choose today or a future date.');
        return false;
      }
      if (!draft.venue_id) {
        toast.error('Select a venue', 'Please choose an available venue.');
        return false;
      }
      if (dateConflict) {
        toast.error('Date unavailable', 'This venue is already booked on the selected date. Pick another date or venue.');
        return false;
      }
      if (selectedVenue && draft.guests > selectedVenue.capacity) {
        toast.error(
          'Capacity exceeded',
          `${selectedVenue.name} accommodates up to ${selectedVenue.capacity} guests.`
        );
        return false;
      }
    }
    if (current === 2 && !draft.package_id) {
      toast.error('Select a package', 'Choose Basic, Standard, Premium, or Luxury.');
      return false;
    }
    if (current === 4) {
      const parsed = contactSchema.safeParse(draft);
      if (!parsed.success) {
        toast.error('Check your details', parsed.error.issues[0].message);
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, 5));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      toast.info('Please sign in to confirm', 'Log in or create an account to lock your booking date.');
      navigate('/login', { state: { from: '/booking' } });
      return;
    }
    if (!validateStep(1) || !validateStep(4)) return;

    try {
      setSubmitting(true);
      const title =
        draft.event_title.trim() ||
        `${selectedCategory?.name || 'Bespoke'} Celebration at ${selectedVenue?.name || 'EventEase'}`;
      const booking = await api.createBooking(user.id, { ...draft, event_title: title });
      setCreatedBooking(booking);
      toast.success('Reservation created!', `Booking ${booking.booking_code} is locked. Complete payment to confirm.`);
      setPayModalOpen(true);
    } catch (err) {
      toast.error('Booking failed', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!createdBooking) return;
    const chosenVendors = vendors.filter((v) =>
      [
        createdBooking.decoration_vendor_id,
        createdBooking.catering_vendor_id,
        createdBooking.photography_vendor_id,
        createdBooking.dj_vendor_id,
        createdBooking.makeup_vendor_id,
        createdBooking.planner_vendor_id,
      ].includes(v.id)
    );
    downloadBookingInvoice({
      booking: { ...createdBooking, payment_status: verifiedPayment ? 'paid' : createdBooking.payment_status },
      payment: verifiedPayment,
      venue: selectedVenue,
      pkg: selectedPkg,
      vendors: chosenVendors,
    });
  };

  const renderVendorSection = (
    title: string,
    list: Vendor[],
    field: keyof Pick<
      BookingDraft,
      | 'decoration_vendor_id'
      | 'catering_vendor_id'
      | 'photography_vendor_id'
      | 'dj_vendor_id'
      | 'makeup_vendor_id'
      | 'planner_vendor_id'
    >
  ) => (
    <div className="rounded-2xl border border-ivory-200 bg-ivory-50/70 p-5">
      <div className="flex items-center justify-between">
        <h4 className="font-serif text-xl font-semibold text-navy-900">{title}</h4>
        {draft[field] && (
          <button
            type="button"
            onClick={() => setDraft((d) => ({ ...d, [field]: '' }))}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Remove
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {list.map((v) => {
          const active = draft[field] === v.id;
          const cost = calculateVendorCost(v, draft.guests);
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, [field]: active ? '' : v.id }))}
              className={`flex items-center gap-3.5 rounded-2xl border bg-white p-3 text-left transition ${
                active
                  ? 'border-gold-500 ring-2 ring-gold-500/25 shadow-md'
                  : 'border-ivory-300 hover:border-gold-400'
              }`}
            >
              <img src={v.image_url} alt={v.name} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-900">{v.name}</p>
                <p className="text-[11px] text-navy-600">
                  {v.city} · ★ {v.rating}
                </p>
                <p className="mt-0.5 text-xs font-bold text-gold-700">
                  {formatINR(cost)}{' '}
                  {v.price_unit.includes('guest') && (
                    <span className="font-normal text-navy-600">({formatINR(v.price)}/guest)</span>
                  )}
                </p>
              </div>
              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${active ? 'border-gold-500 bg-gold-500 text-navy-950' : 'border-ivory-300'}`}>
                {active && <Check className="h-3.5 w-3.5" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Bespoke Concierge Builder"
          title="Design & Book Your Event"
          subtitle="Configure your venue, package, and curated services with real-time pricing and instant double-booking protection."
        />

        {/* Stepper */}
        <div className="mx-auto mt-10 flex max-w-4xl items-center justify-between gap-2 overflow-x-auto pb-2">
          {STEPS.map((s, idx) => {
            const done = step > s.id || Boolean(createdBooking && verifiedPayment);
            const active = step === s.id;
            return (
              <div key={s.id} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  onClick={() => !createdBooking && s.id < step && setStep(s.id)}
                  className="flex shrink-0 items-center gap-2.5 text-left"
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : active
                        ? 'bg-navy-900 text-gold-300 ring-4 ring-gold-400/30'
                        : 'bg-white text-navy-600 border border-ivory-300'
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" /> : s.id}
                  </div>
                  <span className={`hidden text-xs font-semibold sm:inline ${active ? 'text-navy-900' : 'text-navy-600'}`}>
                    {s.title}
                  </span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className={`h-0.5 flex-1 rounded-full ${step > s.id ? 'bg-gold-500' : 'bg-ivory-300'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Main 2-column Layout */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left Form Steps */}
          <div className="lg:col-span-8">
            <div className="luxury-card p-6 sm:p-9">
              {verifiedPayment && createdBooking ? (
                <div className="py-8 text-center">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
                    <CheckCircle2 className="h-10 w-10" />
                  </div>
                  <p className="eyebrow mt-6 justify-center">Reservation Confirmed</p>
                  <h3 className="mt-2 font-serif text-4xl font-semibold text-navy-900">
                    Your Celebration Is Reserved!
                  </h3>
                  <p className="mx-auto mt-3 max-w-md text-sm text-navy-600">
                    Booking <strong className="text-navy-900">{createdBooking.booking_code}</strong> is confirmed and
                    paid. Your verified invoice <strong className="text-navy-900">{verifiedPayment.invoice_number}</strong>{' '}
                    is ready.
                  </p>
                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <button onClick={handleDownloadInvoice} className="btn-gold">
                      <Download className="h-4 w-4" /> Download PDF Invoice
                    </button>
                    <Link to="/dashboard/customer" className="btn-navy">
                      Go to My Dashboard
                    </Link>
                  </div>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  {/* STEP 1: Event & Venue */}
                  {step === 1 && (
                    <motion.div
                      key="step-1"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="font-serif text-3xl font-semibold text-navy-900">Event Details &amp; Venue</h3>
                        <p className="mt-1 text-sm text-navy-600">Choose your occasion, preferred date, guest count, and signature venue.</p>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label className="luxury-label">Event Category *</label>
                          <select
                            value={draft.category_id}
                            onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}
                            className="luxury-input"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="luxury-label">Celebration Title</label>
                          <input
                            value={draft.event_title}
                            onChange={(e) => setDraft({ ...draft, event_title: e.target.value })}
                            className="luxury-input"
                            placeholder="e.g. Sharma-Verma Royal Wedding"
                          />
                        </div>

                        <div>
                          <label className="luxury-label">Event Date *</label>
                          <div className="relative">
                            <Calendar className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gold-600" />
                            <input
                              type="date"
                              min={new Date().toISOString().split('T')[0]}
                              value={draft.event_date}
                              onChange={(e) => setDraft({ ...draft, event_date: e.target.value })}
                              className={`luxury-input pl-10 ${dateConflict ? '!border-rose-500 ring-2 ring-rose-200' : ''}`}
                            />
                          </div>
                          {dateConflict && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              This venue is already booked on {draft.event_date}. Choose another date!
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="luxury-label">Number of Guests *</label>
                          <div className="relative">
                            <Users className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gold-600" />
                            <input
                              type="number"
                              min={10}
                              max={2000}
                              value={draft.guests}
                              onChange={(e) => setDraft({ ...draft, guests: Math.max(10, Number(e.target.value) || 10) })}
                              className="luxury-input pl-10"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="luxury-label">Select Venue *</label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {venues.map((v) => {
                            const active = draft.venue_id === v.id;
                            const tooSmall = draft.guests > v.capacity;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setDraft({ ...draft, venue_id: v.id })}
                                className={`group overflow-hidden rounded-2xl border bg-white text-left transition ${
                                  active
                                    ? 'border-gold-500 ring-2 ring-gold-500/30 shadow-luxury'
                                    : 'border-ivory-300 hover:border-gold-400'
                                }`}
                              >
                                <div className="relative h-28 overflow-hidden">
                                  <img src={v.image_url} alt={v.name} className="h-full w-full object-cover" />
                                  {active && (
                                    <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-navy-950">
                                      <Check className="h-4 w-4" />
                                    </span>
                                  )}
                                  {tooSmall && (
                                    <span className="absolute left-2.5 top-2.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                      Max {v.capacity} guests
                                    </span>
                                  )}
                                </div>
                                <div className="p-3.5">
                                  <p className="font-serif text-lg font-semibold text-navy-900">{v.name}</p>
                                  <div className="mt-1 flex items-center justify-between text-xs text-navy-600">
                                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-gold-600" /> {v.city}</span>
                                    <span className="font-bold text-navy-900">{formatINR(v.price_per_day)}</span>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {reservedDates.length > 0 && (
                          <p className="mt-2.5 text-xs text-navy-600">
                            Already reserved dates for <strong>{selectedVenue?.name}</strong>:{' '}
                            <span className="font-medium text-rose-700">{reservedDates.join(', ')}</span>
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 2: Package Selection */}
                  {step === 2 && (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="font-serif text-3xl font-semibold text-navy-900">Choose Your Package</h3>
                        <p className="mt-1 text-sm text-navy-600">Select the core production tier for your event.</p>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {packages.map((pkg) => {
                          const active = draft.package_id === pkg.id;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() => setDraft({ ...draft, package_id: pkg.id })}
                              className={`relative rounded-2xl border p-6 text-left transition ${
                                active
                                  ? 'border-gold-500 bg-navy-950 text-white shadow-luxury-lg'
                                  : 'border-ivory-300 bg-white text-navy-900 hover:border-gold-400'
                              }`}
                            >
                              {pkg.is_popular && (
                                <span className="absolute right-4 top-4 rounded-full bg-gold-gradient px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy-950">
                                  Popular
                                </span>
                              )}
                              <p className={`text-xs font-bold uppercase tracking-[0.18em] ${active ? 'text-gold-300' : 'text-gold-600'}`}>
                                {pkg.name}
                              </p>
                              <p className="mt-2 font-serif text-3xl font-semibold">{formatINR(pkg.price)}</p>
                              <p className={`text-xs ${active ? 'text-ivory-200/70' : 'text-navy-600'}`}>
                                Up to {pkg.guest_limit} guests
                              </p>
                              <ul className="mt-4 space-y-1.5 text-xs">
                                {pkg.features.slice(0, 4).map((f) => (
                                  <li key={f} className="flex items-start gap-2">
                                    <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-gold-400' : 'text-gold-600'}`} />
                                    <span className={active ? 'text-ivory-100/90' : 'text-navy-700'}>{f}</span>
                                  </li>
                                ))}
                              </ul>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 3: Services & Vendors */}
                  {step === 3 && (
                    <motion.div
                      key="step-3"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      className="space-y-5"
                    >
                      <div>
                        <h3 className="font-serif text-3xl font-semibold text-navy-900">Customize Event Services</h3>
                        <p className="mt-1 text-sm text-navy-600">
                          Handpick your decoration, catering, photography, DJ, makeup, and planning partners (all optional).
                        </p>
                      </div>
                      {renderVendorSection('Decoration & Scenography', vendorsByRole.decorator, 'decoration_vendor_id')}
                      {renderVendorSection(`Catering (Scaled for ${draft.guests} Guests)`, vendorsByRole.caterer, 'catering_vendor_id')}
                      {renderVendorSection('Photography & Cinema', vendorsByRole.photographer, 'photography_vendor_id')}
                      {renderVendorSection('DJ & Entertainment', vendorsByRole.dj, 'dj_vendor_id')}
                      {renderVendorSection('Makeup & Bridal Styling', vendorsByRole.makeup_artist, 'makeup_vendor_id')}
                      {renderVendorSection('Lead Event Planner', vendorsByRole.event_planner, 'planner_vendor_id')}
                    </motion.div>
                  )}

                  {/* STEP 4: Personal Details & Coupon */}
                  {step === 4 && (
                    <motion.div
                      key="step-4"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="font-serif text-3xl font-semibold text-navy-900">Your Personal Details</h3>
                        <p className="mt-1 text-sm text-navy-600">Where should we send your itinerary, concierge notes, and official tax invoice?</p>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label className="luxury-label">Full Name *</label>
                          <input
                            value={draft.customer_name}
                            onChange={(e) => setDraft({ ...draft, customer_name: e.target.value })}
                            className="luxury-input"
                            placeholder="Aarav Mehta"
                          />
                        </div>
                        <div>
                          <label className="luxury-label">Email Address *</label>
                          <input
                            type="email"
                            value={draft.customer_email}
                            onChange={(e) => setDraft({ ...draft, customer_email: e.target.value })}
                            className="luxury-input"
                            placeholder="aarav@example.com"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="luxury-label">Phone Number *</label>
                          <input
                            value={draft.customer_phone}
                            onChange={(e) => setDraft({ ...draft, customer_phone: e.target.value })}
                            className="luxury-input"
                            placeholder="+91 98201 55410"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="luxury-label">Special Requests / Dietary Notes</label>
                          <textarea
                            rows={4}
                            value={draft.special_requests}
                            onChange={(e) => setDraft({ ...draft, special_requests: e.target.value })}
                            className="luxury-input resize-none"
                            placeholder="Jain cuisine preferences, floral palette, fireworks permissions, VIP seating…"
                          />
                        </div>
                      </div>

                      {/* Coupon */}
                      <div className="rounded-2xl border border-gold-300/60 bg-ivory-100 p-5">
                        <label className="luxury-label flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-gold-600" /> Privilege Coupon Code
                        </label>
                        <div className="flex gap-2.5">
                          <input
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            className="luxury-input uppercase"
                            placeholder="e.g. EASE10"
                          />
                          <button type="button" onClick={applyCoupon} className="btn-navy shrink-0">
                            Apply
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-navy-600">
                          Available codes: <strong>EASE10</strong> (10% off), <strong>LUXURY25K</strong> (₹25k off ₹2.5L+), <strong>WEDDING15</strong> (15% off ₹3L+).
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* STEP 5: Final Review */}
                  {step === 5 && (
                    <motion.div
                      key="step-5"
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      className="space-y-6"
                    >
                      <div>
                        <h3 className="font-serif text-3xl font-semibold text-navy-900">Review &amp; Confirm Booking</h3>
                        <p className="mt-1 text-sm text-navy-600">Verify your celebration itinerary before proceeding to Razorpay test-mode payment.</p>
                      </div>

                      <div className="grid gap-4 rounded-2xl border border-ivory-200 bg-ivory-50 p-5 sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-navy-600">Occasion</p>
                          <p className="mt-1 font-serif text-xl font-semibold text-navy-900">
                            {draft.event_title || `${selectedCategory?.name} Celebration`}
                          </p>
                          <p className="text-xs text-navy-600">{selectedCategory?.name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-navy-600">Date &amp; Scale</p>
                          <p className="mt-1 text-sm font-semibold text-navy-900">{formatDate(draft.event_date)}</p>
                          <p className="text-xs text-navy-600">{draft.guests} guests</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-navy-600">Venue</p>
                          <p className="mt-1 text-sm font-semibold text-navy-900">{selectedVenue?.name || 'Custom'}</p>
                          <p className="text-xs text-navy-600">{selectedVenue?.city}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-navy-600">Contact</p>
                          <p className="mt-1 text-sm font-semibold text-navy-900">{draft.customer_name}</p>
                          <p className="text-xs text-navy-600">{draft.customer_email} · {draft.customer_phone}</p>
                        </div>
                      </div>

                      {!user && (
                        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                          You are not signed in yet. Clicking Confirm will prompt you to sign in so your reservation is saved securely to your account.
                        </div>
                      )}

                      <div className="flex items-start gap-2.5 rounded-2xl bg-navy-950 p-4 text-xs text-ivory-200">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                        <span>
                          Clicking <strong>Confirm &amp; Pay</strong> locks your venue date in our database (preventing double bookings) and opens Razorpay Test-Mode Checkout.
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}

              {/* Step Navigation Controls */}
              {!(verifiedPayment && createdBooking) && (
                <div className="mt-8 flex items-center justify-between border-t border-ivory-200 pt-6">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="btn-outline-navy disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" /> Previous
                  </button>

                  {step < 5 ? (
                    <button type="button" onClick={goNext} className="btn-navy">
                      Continue <ArrowRight className="h-4 w-4 text-gold-300" />
                    </button>
                  ) : createdBooking ? (
                    <button type="button" onClick={() => setPayModalOpen(true)} className="btn-gold">
                      Complete Payment ({formatINR(createdBooking.total_amount)})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting || dateConflict}
                      onClick={handleConfirmBooking}
                      className="btn-gold"
                    >
                      <Sparkles className="h-4 w-4" />
                      {submitting ? 'Reserving Date…' : `Confirm & Pay ${formatINR(breakdown.total)}`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Live Summary Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl border border-gold-300/50 bg-navy-950 p-7 text-white shadow-luxury-lg">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Live Investment</p>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-gold-200">
                  {draft.guests} Guests
                </span>
              </div>

              <div className="mt-5 space-y-2.5 border-b border-white/10 pb-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ivory-200/75">Venue Charter</span>
                  <span className="font-semibold">{formatINR(breakdown.venueTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ivory-200/75">{selectedPkg?.name || 'Package'} Tier</span>
                  <span className="font-semibold">{formatINR(breakdown.packageTotal)}</span>
                </div>
                {breakdown.decorationTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">Decoration</span>
                    <span className="font-semibold">{formatINR(breakdown.decorationTotal)}</span>
                  </div>
                )}
                {breakdown.cateringTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">Catering</span>
                    <span className="font-semibold">{formatINR(breakdown.cateringTotal)}</span>
                  </div>
                )}
                {breakdown.photographyTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">Photography</span>
                    <span className="font-semibold">{formatINR(breakdown.photographyTotal)}</span>
                  </div>
                )}
                {breakdown.djTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">DJ &amp; Sound</span>
                    <span className="font-semibold">{formatINR(breakdown.djTotal)}</span>
                  </div>
                )}
                {breakdown.makeupTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">Makeup Artist</span>
                    <span className="font-semibold">{formatINR(breakdown.makeupTotal)}</span>
                  </div>
                )}
                {breakdown.plannerTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ivory-200/75">Lead Planner</span>
                    <span className="font-semibold">{formatINR(breakdown.plannerTotal)}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-ivory-200/80">
                  <span>Subtotal</span>
                  <span>{formatINR(breakdown.subtotal)}</span>
                </div>
                {breakdown.discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount ({breakdown.appliedCoupon?.code})</span>
                    <span>- {formatINR(breakdown.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ivory-200/80">
                  <span>GST (18%)</span>
                  <span>{formatINR(breakdown.tax)}</span>
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-gold-400/40 pt-4">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-300">Grand Total</span>
                  <span className="font-serif text-4xl font-semibold text-white">{formatINR(breakdown.total)}</span>
                </div>
              </div>

              {events.length > 0 && draft.event_id && (
                <div className="mt-6 rounded-2xl bg-white/5 p-3.5 text-xs text-ivory-200/80">
                  Customizing: <strong className="text-gold-200">{events.find((e) => e.id === draft.event_id)?.title}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Razorpay Checkout Modal */}
      <RazorpayCheckoutModal
        open={payModalOpen}
        booking={createdBooking}
        onClose={() => setPayModalOpen(false)}
        onVerified={(result) => {
          setVerifiedPayment(
            result.payment || {
              id: 'verified',
              booking_id: createdBooking?.id || '',
              user_id: user?.id || '',
              razorpay_order_id: 'verified',
              amount: createdBooking?.total_amount || 0,
              currency: 'INR',
              status: 'captured',
              payment_method: 'razorpay',
              invoice_number: result.invoice_number,
              created_at: new Date().toISOString(),
            }
          );
          if (createdBooking) {
            setCreatedBooking({ ...createdBooking, status: 'confirmed', payment_status: 'paid' });
          }
          toast.success('Payment Verified!', `Invoice ${result.invoice_number} is ready.`);
        }}
        onError={(msg) => toast.error('Payment Error', msg)}
      />
    </div>
  );
}
