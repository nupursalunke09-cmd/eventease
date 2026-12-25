import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  IndianRupee,
  Layers,
  Plus,
  Star,
  Tag,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type {
  Booking,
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
  VendorRole,
} from '../types';
import { formatDate, formatINR, statusBadgeClass, vendorRoleLabel } from '../utils/format';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'events'
  | 'users'
  | 'packages'
  | 'venues'
  | 'vendors'
  | 'payments'
  | 'reviews'
  | 'coupons';

const PIE_COLORS = ['#0B1B34', '#C9A45C', '#1A345C', '#B08B40', '#E0C387', '#5C677D'];

export default function AdminDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Quick Add Forms
  const [newCoupon, setNewCoupon] = useState({ code: '', description: '', discount_type: 'percent' as 'percent' | 'fixed', discount_value: 10, min_order_amount: 100000 });
  const [newVenue, setNewVenue] = useState({ name: '', city: 'Mumbai', capacity: 300, price_per_day: 150000 });
  const [newVendor, setNewVendor] = useState({ name: '', role: 'decorator' as VendorRole, city: 'Mumbai', price: 85000, price_unit: 'per event' });

  useEffect(() => {
    const load = async () => {
      const [cat, profs, bkgs, pays] = await Promise.all([
        api.getCatalog(),
        api.getAllProfiles(),
        api.getBookings(),
        api.getPayments(),
      ]);
      setCategories(cat.categories);
      setEvents(cat.events);
      setPackages(cat.packages);
      setVenues(cat.venues);
      setVendors(cat.vendors);
      setCoupons(cat.coupons);
      setReviews(cat.reviews);
      setProfiles(profs);
      setBookings(bkgs);
      setPayments(pays);
    };
    load();
    return subscribeDataChanges(load);
  }, []);

  const kpis = useMemo(() => {
    const revenue = payments
      .filter((p) => p.status === 'captured')
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const pending = bookings.filter((b) => b.status === 'pending').length;
    return {
      totalUsers: profiles.length,
      totalEvents: events.length,
      totalBookings: bookings.length,
      totalRevenue: revenue,
      pendingBookings: pending,
    };
  }, [profiles, events, bookings, payments]);

  const revenueSeries = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => ({
      month: m,
      revenue: Math.round(450000 + idx * 290000 + (idx % 2 === 0 ? 180000 : -40000)),
    }));
  }, []);

  const categoryBreakdown = useMemo(() => {
    return categories.slice(0, 6).map((c) => ({
      name: c.name,
      value: Math.max(1, events.filter((e) => e.category_id === c.id).length),
    }));
  }, [categories, events]);

  const TABS: { id: AdminTab; label: string; icon: typeof Users }[] = [
    { id: 'overview', label: 'Overview', icon: IndianRupee },
    { id: 'bookings', label: 'Bookings', icon: Check },
    { id: 'events', label: 'Events', icon: CalendarDays },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'packages', label: 'Packages', icon: Layers },
    { id: 'venues', label: 'Venues', icon: Building2 },
    { id: 'vendors', label: 'Vendors', icon: Wrench },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'coupons', label: 'Coupons', icon: Tag },
  ];

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveCoupon(newCoupon);
      setNewCoupon({ code: '', description: '', discount_type: 'percent', discount_value: 10, min_order_amount: 100000 });
      toast.success('Coupon created');
    } catch (err) {
      toast.error('Coupon error', (err as Error).message);
    }
  };

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVenue.name.trim()) return;
    await api.saveVenue(newVenue);
    setNewVenue({ name: '', city: 'Mumbai', capacity: 300, price_per_day: 150000 });
    toast.success('Venue added');
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendor.name.trim()) return;
    await api.saveVendor(newVendor);
    setNewVendor({ name: '', role: 'decorator', city: 'Mumbai', price: 85000, price_unit: 'per event' });
    toast.success('Vendor added');
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="rounded-3xl bg-navy-950 p-7 text-white shadow-luxury-lg sm:p-9">
          <p className="eyebrow text-gold-300">Executive Control Room</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">EventEase Admin Dashboard</h1>
          <p className="mt-1 text-sm text-ivory-200/75">
            Real-time governance across users, events, bookings, packages, vendors, venues, payments, and promotions.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Total Users', value: kpis.totalUsers, icon: Users },
            { label: 'Total Events', value: kpis.totalEvents, icon: CalendarDays },
            { label: 'Total Bookings', value: kpis.totalBookings, icon: Check },
            { label: 'Pending', value: kpis.pendingBookings, icon: Clock },
            { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), icon: IndianRupee },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="luxury-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-navy-600">{k.label}</span>
                  <Icon className="h-4 w-4 text-gold-600" />
                </div>
                <p className="mt-2 font-serif text-3xl font-semibold text-navy-900">{k.value}</p>
              </div>
            );
          })}
        </div>

        {/* Tab Strip */}
        <div className="mt-8 flex flex-wrap gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-navy-900 text-gold-200 shadow-luxury'
                    : 'border border-ivory-300 bg-white text-navy-700 hover:border-gold-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="luxury-card mt-5 p-6 sm:p-8">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h3 className="font-serif text-2xl font-semibold text-navy-900">Revenue Trend (INR)</h3>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueSeries}>
                      <defs>
                        <linearGradient id="goldRev" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C9A45C" stopOpacity={0.55} />
                          <stop offset="95%" stopColor="#C9A45C" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C2" />
                      <XAxis dataKey="month" tick={{ fill: '#0B1B34', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#0B1B34', fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
                      <Tooltip formatter={(val: number) => formatINR(val)} />
                      <Area type="monotone" dataKey="revenue" stroke="#0B1B34" strokeWidth={2.5} fill="url(#goldRev)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="lg:col-span-4">
                <h3 className="font-serif text-2xl font-semibold text-navy-900">Portfolio Mix</h3>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryBreakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                        {categoryBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {tab === 'bookings' && (
            <div className="overflow-x-auto">
              <h3 className="mb-4 font-serif text-3xl font-semibold text-navy-900">Manage Bookings</h3>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Event &amp; Client</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-gold-700">{b.booking_code}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{b.event_title}</p>
                        <p className="text-xs text-navy-600">{b.customer_name}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{formatDate(b.event_date)}</td>
                      <td className="px-4 py-3 font-semibold">{formatINR(b.total_amount)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(b.payment_status)}`}>
                          {b.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={b.status}
                          onChange={(e) => api.updateBookingStatus(b.id, e.target.value as BookingStatus).then(() => toast.success('Booking updated'))}
                          className="rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-xs font-semibold"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* EVENTS */}
          {tab === 'events' && (
            <div className="overflow-x-auto">
              <h3 className="mb-4 font-serif text-3xl font-semibold text-navy-900">Manage Events</h3>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Featured</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-4 py-3 font-semibold text-navy-900">{ev.title}</td>
                      <td className="px-4 py-3 text-navy-600">{ev.city}</td>
                      <td className="px-4 py-3 font-semibold">{formatINR(ev.base_price)}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => api.saveEvent({ ...ev, is_featured: !ev.is_featured })}
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${ev.is_featured ? 'bg-gold-500 text-navy-950' : 'bg-ivory-200 text-navy-700'}`}
                        >
                          {ev.is_featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => api.deleteEvent(ev.id).then(() => toast.info('Event removed'))} className="text-rose-600 hover:underline text-xs font-semibold">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="overflow-x-auto">
              <h3 className="mb-4 font-serif text-3xl font-semibold text-navy-900">Manage Users &amp; Roles</h3>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {profiles.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-navy-900">{p.full_name}</td>
                      <td className="px-4 py-3 text-navy-600">{p.email}</td>
                      <td className="px-4 py-3 text-navy-600">{p.city}</td>
                      <td className="px-4 py-3">
                        <select
                          value={p.role}
                          onChange={(e) => api.updateUserRole(p.id, e.target.value as UserRole).then(() => toast.success('Role updated'))}
                          className="rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-xs font-semibold uppercase"
                        >
                          <option value="customer">Customer</option>
                          <option value="organizer">Organizer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PACKAGES */}
          {tab === 'packages' && (
            <div>
              <h3 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Manage Packages</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {packages.map((pkg) => (
                  <div key={pkg.id} className="rounded-2xl border border-ivory-200 bg-ivory-50 p-5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-serif text-2xl font-semibold text-navy-900">{pkg.name}</h4>
                      <span className="text-xs font-semibold text-gold-700">Up to {pkg.guest_limit} guests</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <label className="luxury-label">Price (INR)</label>
                        <input
                          type="number"
                          defaultValue={pkg.price}
                          onBlur={(e) => api.savePackage({ ...pkg, price: Number(e.target.value) }).then(() => toast.success(`${pkg.name} updated`))}
                          className="luxury-input"
                        />
                      </div>
                      <div>
                        <label className="luxury-label">Guest Limit</label>
                        <input
                          type="number"
                          defaultValue={pkg.guest_limit}
                          onBlur={(e) => api.savePackage({ ...pkg, guest_limit: Number(e.target.value) }).then(() => toast.success(`${pkg.name} updated`))}
                          className="luxury-input"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VENUES */}
          {tab === 'venues' && (
            <div>
              <h3 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Manage Venues</h3>
              <form onSubmit={handleCreateVenue} className="mb-6 grid gap-3 rounded-2xl bg-ivory-100 p-4 sm:grid-cols-5">
                <input required placeholder="Venue Name" value={newVenue.name} onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })} className="luxury-input sm:col-span-2" />
                <input placeholder="City" value={newVenue.city} onChange={(e) => setNewVenue({ ...newVenue, city: e.target.value })} className="luxury-input" />
                <input type="number" placeholder="Price/day" value={newVenue.price_per_day} onChange={(e) => setNewVenue({ ...newVenue, price_per_day: Number(e.target.value) })} className="luxury-input" />
                <button type="submit" className="btn-navy !rounded-xl"><Plus className="h-4 w-4" /> Add</button>
              </form>
              <div className="space-y-2.5">
                {venues.map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-200 p-4">
                    <div>
                      <p className="font-semibold text-navy-900">{v.name}</p>
                      <p className="text-xs text-navy-600">{v.city} · Cap {v.capacity} · {formatINR(v.price_per_day)}/day</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => api.saveVenue({ ...v, is_available: !v.is_available })}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${v.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
                      >
                        {v.is_available ? 'Available' : 'Paused'}
                      </button>
                      <button onClick={() => api.deleteVenue(v.id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-full"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VENDORS */}
          {tab === 'vendors' && (
            <div>
              <h3 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Manage Vendors</h3>
              <form onSubmit={handleCreateVendor} className="mb-6 grid gap-3 rounded-2xl bg-ivory-100 p-4 sm:grid-cols-5">
                <input required placeholder="Vendor Name" value={newVendor.name} onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })} className="luxury-input" />
                <select value={newVendor.role} onChange={(e) => setNewVendor({ ...newVendor, role: e.target.value as VendorRole })} className="luxury-input">
                  <option value="decorator">Decorator</option>
                  <option value="caterer">Caterer</option>
                  <option value="photographer">Photographer</option>
                  <option value="dj">DJ</option>
                  <option value="makeup_artist">Makeup Artist</option>
                  <option value="event_planner">Event Planner</option>
                </select>
                <input placeholder="City" value={newVendor.city} onChange={(e) => setNewVendor({ ...newVendor, city: e.target.value })} className="luxury-input" />
                <input type="number" placeholder="Price" value={newVendor.price} onChange={(e) => setNewVendor({ ...newVendor, price: Number(e.target.value) })} className="luxury-input" />
                <button type="submit" className="btn-navy !rounded-xl"><Plus className="h-4 w-4" /> Add</button>
              </form>
              <div className="space-y-2.5">
                {vendors.map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-200 p-4">
                    <div>
                      <p className="font-semibold text-navy-900">{v.name}</p>
                      <p className="text-xs text-navy-600">{vendorRoleLabel(v.role)} · {v.city} · {formatINR(v.price)} {v.price_unit}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => api.saveVendor({ ...v, is_available: !v.is_available })}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${v.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
                      >
                        {v.is_available ? 'Available' : 'Busy'}
                      </button>
                      <button onClick={() => api.deleteVendor(v.id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-full"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {tab === 'payments' && (
            <div className="overflow-x-auto">
              <h3 className="mb-4 font-serif text-3xl font-semibold text-navy-900">Manage Payments</h3>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Razorpay Payment ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-navy-900">{p.invoice_number || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-navy-600">{p.razorpay_payment_id || p.razorpay_order_id}</td>
                      <td className="px-4 py-3 font-semibold">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(p.status)}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* REVIEWS */}
          {tab === 'reviews' && (
            <div className="space-y-3">
              <h3 className="mb-4 font-serif text-3xl font-semibold text-navy-900">Manage Reviews</h3>
              {reviews.map((r) => (
                <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-ivory-200 p-4">
                  <div className="max-w-2xl">
                    <p className="font-semibold text-navy-900">{r.author_name} · <span className="text-gold-600">{'★'.repeat(r.rating)}</span></p>
                    <p className="font-serif text-lg font-semibold text-navy-800">{r.title}</p>
                    <p className="text-xs text-navy-600">{r.comment}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => api.toggleReviewApproval(r.id, !r.is_approved)}
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${r.is_approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
                    >
                      {r.is_approved ? 'Approved' : 'Hidden'}
                    </button>
                    <button onClick={() => api.deleteReview(r.id)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-full"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* COUPONS */}
          {tab === 'coupons' && (
            <div>
              <h3 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Manage Coupons</h3>
              <form onSubmit={handleCreateCoupon} className="mb-6 grid gap-3 rounded-2xl bg-ivory-100 p-4 sm:grid-cols-5">
                <input required placeholder="CODE (e.g. GALA20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="luxury-input uppercase" />
                <select value={newCoupon.discount_type} onChange={(e) => setNewCoupon({ ...newCoupon, discount_type: e.target.value as 'percent' | 'fixed' })} className="luxury-input">
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed (INR)</option>
                </select>
                <input type="number" required placeholder="Value" value={newCoupon.discount_value} onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: Number(e.target.value) })} className="luxury-input" />
                <input type="number" placeholder="Min Order" value={newCoupon.min_order_amount} onChange={(e) => setNewCoupon({ ...newCoupon, min_order_amount: Number(e.target.value) })} className="luxury-input" />
                <button type="submit" className="btn-navy !rounded-xl"><Plus className="h-4 w-4" /> Create</button>
              </form>
              <div className="space-y-2.5">
                {coupons.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-200 p-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-navy-900">{c.code}</p>
                      <p className="text-xs text-navy-600">
                        {c.discount_type === 'percent' ? `${c.discount_value}% off` : `${formatINR(c.discount_value)} off`} · Min {formatINR(c.min_order_amount)} · Used {c.used_count}/{c.usage_limit}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => api.saveCoupon({ ...c, is_active: !c.is_active })}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-ivory-200 text-navy-600'}`}
                      >
                        {c.is_active ? 'Active' : 'Paused'}
                      </button>
                      <button onClick={() => api.deleteCoupon(c.id)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-full"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
