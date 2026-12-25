import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Heart,
  History,
  Star,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type {
  AppNotification,
  Booking,
  EventItem,
  PackageTier,
  PaymentRecord,
  Review,
  Venue,
  Vendor,
  WishlistItem,
} from '../types';
import { formatDate, formatINR, statusBadgeClass } from '../utils/format';
import { downloadBookingInvoice } from '../utils/invoice';

type Tab = 'upcoming' | 'bookings' | 'history' | 'payments' | 'wishlist' | 'reviews' | 'profile' | 'notifications';

export default function CustomerDashboard() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<Tab>('upcoming');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [payTarget, setPayTarget] = useState<Booking | null>(null);
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', city: '', bio: '' });
  const [newReview, setNewReview] = useState({ event_id: '', rating: 5, title: '', comment: '' });

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      full_name: user.full_name,
      phone: user.phone || '',
      city: user.city || '',
      bio: user.bio || '',
    });
    const load = async () => {
      const [cat, bkg, pay, wl, notifs] = await Promise.all([
        api.getCatalog(),
        api.getBookings({ userId: user.id }),
        api.getPayments(user.id),
        api.getWishlist(user.id),
        api.getNotifications(user.id),
      ]);
      setEvents(cat.events);
      setVenues(cat.venues);
      setPackages(cat.packages);
      setVendors(cat.vendors);
      setReviews(cat.reviews.filter((r) => r.user_id === user.id));
      setBookings(bkg);
      setPayments(pay);
      setWishlist(wl);
      setNotifications(notifs);
    };
    load();
    return subscribeDataChanges(load);
  }, [user]);

  const today = new Date().toISOString().split('T')[0];
  const upcoming = useMemo(
    () => bookings.filter((b) => b.event_date >= today && b.status !== 'cancelled'),
    [bookings, today]
  );
  const history = useMemo(
    () => bookings.filter((b) => b.event_date < today || b.status === 'cancelled' || b.status === 'completed'),
    [bookings, today]
  );
  const wishlistEvents = useMemo(
    () => events.filter((e) => wishlist.some((w) => w.event_id === e.id)),
    [events, wishlist]
  );
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  const handleInvoice = (b: Booking) => {
    const payment = payments.find((p) => p.booking_id === b.id && p.status === 'captured') || null;
    const venue = venues.find((v) => v.id === b.venue_id) || null;
    const pkg = packages.find((p) => p.id === b.package_id) || null;
    const chosenVendors = vendors.filter((v) =>
      [b.decoration_vendor_id, b.catering_vendor_id, b.photography_vendor_id, b.dj_vendor_id, b.makeup_vendor_id, b.planner_vendor_id].includes(v.id)
    );
    downloadBookingInvoice({ booking: b, payment, venue, pkg, vendors: chosenVendors });
    toast.success('Invoice downloaded', `${b.booking_code} PDF saved.`);
  };

  const handleCancel = async (b: Booking) => {
    if (!window.confirm(`Cancel booking ${b.booking_code}? This will release the reserved venue date.`)) return;
    await api.updateBookingStatus(b.id, 'cancelled');
    toast.success('Booking cancelled', 'Your reserved venue date has been released.');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(profileForm);
    toast.success('Profile updated', 'Your changes have been saved.');
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newReview.comment.trim()) return;
    await api.addReview({
      user_id: user.id,
      event_id: newReview.event_id || null,
      author_name: user.full_name,
      rating: newReview.rating,
      title: newReview.title.trim() || 'Memorable Experience',
      comment: newReview.comment.trim(),
    });
    setNewReview({ event_id: '', rating: 5, title: '', comment: '' });
    toast.success('Review published', 'Thank you for sharing your story.');
  };

  const navItems: { id: Tab; label: string; icon: typeof Calendar; badge?: number }[] = [
    { id: 'upcoming', label: 'Upcoming Events', icon: Calendar, badge: upcoming.length },
    { id: 'bookings', label: 'My Bookings', icon: CheckCircle2, badge: bookings.length },
    { id: 'history', label: 'Booking History', icon: History },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistEvents.length },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const renderBookingTable = (list: Booking[]) =>
    list.length === 0 ? (
      <div className="py-12 text-center">
        <p className="font-serif text-2xl text-navy-900">No bookings here yet</p>
        <Link to="/booking" className="btn-gold mt-4">Plan a New Event</Link>
      </div>
    ) : (
      <div className="space-y-4">
        {list.map((b) => {
          const venue = venues.find((v) => v.id === b.venue_id);
          return (
            <div key={b.id} className="rounded-2xl border border-ivory-200 bg-ivory-50/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-gold-700">{b.booking_code}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(b.status)}`}>
                      {b.status}
                    </span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(b.payment_status)}`}>
                      Payment: {b.payment_status}
                    </span>
                  </div>
                  <h4 className="mt-2 font-serif text-2xl font-semibold text-navy-900">{b.event_title}</h4>
                  <p className="mt-1 text-xs text-navy-600">
                    {formatDate(b.event_date)} · {b.guests} guests{venue ? ` · ${venue.name}, ${venue.city}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-navy-600">Total</p>
                  <p className="font-serif text-3xl font-semibold text-navy-900">{formatINR(b.total_amount)}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-ivory-200 pt-4">
                {b.payment_status !== 'paid' && b.status !== 'cancelled' && (
                  <button onClick={() => setPayTarget(b)} className="btn-gold !px-4 !py-2 !text-xs">
                    Pay Now
                  </button>
                )}
                <button onClick={() => handleInvoice(b)} className="btn-outline-navy !px-4 !py-2 !text-xs">
                  <Download className="h-3.5 w-3.5" /> Download Invoice
                </button>
                {b.status !== 'cancelled' && b.status !== 'completed' && (
                  <button
                    onClick={() => handleCancel(b)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-navy-950 p-7 text-white shadow-luxury-lg sm:p-9">
          <div>
            <p className="eyebrow text-gold-300">Client Atelier</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold">Welcome, {user?.full_name}</h1>
            <p className="mt-1 text-sm text-ivory-200/75">{user?.email} · {user?.city}</p>
          </div>
          <Link to="/booking" className="btn-gold">Plan New Event</Link>
        </div>

        <div className="mt-8 grid gap-7 lg:grid-cols-12">
          {/* Sidebar */}
          <aside className="lg:col-span-3">
            <div className="luxury-card p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      active ? 'bg-navy-900 text-gold-200' : 'text-navy-700 hover:bg-ivory-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {Boolean(item.badge) && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${active ? 'bg-gold-500 text-navy-950' : 'bg-ivory-200 text-navy-800'}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Content Panel */}
          <div className="lg:col-span-9">
            <div className="luxury-card p-6 sm:p-8">
              {tab === 'upcoming' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Upcoming Events</h2>
                  {renderBookingTable(upcoming)}
                </>
              )}

              {tab === 'bookings' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">My Bookings</h2>
                  {renderBookingTable(bookings)}
                </>
              )}

              {tab === 'history' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Booking History</h2>
                  {renderBookingTable(history)}
                </>
              )}

              {tab === 'payments' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Payment History</h2>
                  {payments.length === 0 ? (
                    <p className="py-10 text-center text-sm text-navy-600">No payment transactions recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                          <tr>
                            <th className="px-4 py-3">Invoice</th>
                            <th className="px-4 py-3">Razorpay ID</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ivory-200">
                          {payments.map((p) => {
                            const booking = bookings.find((b) => b.id === p.booking_id);
                            return (
                              <tr key={p.id}>
                                <td className="px-4 py-3.5 font-semibold text-navy-900">{p.invoice_number || 'Pending'}</td>
                                <td className="px-4 py-3.5 font-mono text-xs text-navy-600">{p.razorpay_payment_id || p.razorpay_order_id}</td>
                                <td className="px-4 py-3.5 font-semibold text-navy-900">{formatINR(p.amount)}</td>
                                <td className="px-4 py-3.5">
                                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(p.status)}`}>
                                    {p.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  {booking && (
                                    <button onClick={() => handleInvoice(booking)} className="text-xs font-semibold text-gold-700 hover:underline">
                                      PDF Invoice
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}

              {tab === 'wishlist' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Saved Wishlist</h2>
                  {wishlistEvents.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-sm text-navy-600">You have no saved events yet.</p>
                      <Link to="/events" className="btn-navy mt-4">Explore Events</Link>
                    </div>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2">
                      {wishlistEvents.map((ev) => (
                        <div key={ev.id} className="overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                          <img src={ev.image_url} alt={ev.title} className="h-40 w-full object-cover" />
                          <div className="p-4">
                            <h4 className="font-serif text-xl font-semibold text-navy-900">{ev.title}</h4>
                            <p className="text-xs text-navy-600">{ev.city} · From {formatINR(ev.base_price)}</p>
                            <div className="mt-4 flex gap-2">
                              <Link to={`/booking?eventId=${ev.id}`} className="btn-gold !px-4 !py-2 !text-xs flex-1">Book Now</Link>
                              <button
                                onClick={async () => {
                                  if (user) await api.toggleWishlist(user.id, ev.id);
                                  toast.info('Removed from wishlist');
                                }}
                                className="rounded-full border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === 'reviews' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">My Reviews</h2>
                  <form onSubmit={handleAddReview} className="mb-7 rounded-2xl border border-ivory-200 bg-ivory-50 p-5">
                    <h4 className="font-semibold text-navy-900">Write a Review</h4>
                    <div className="mt-3 flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button key={s} type="button" onClick={() => setNewReview({ ...newReview, rating: s })}>
                          <Star className={`h-5 w-5 ${s <= newReview.rating ? 'fill-gold-500 text-gold-500' : 'text-ivory-300'}`} />
                        </button>
                      ))}
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <select
                        value={newReview.event_id}
                        onChange={(e) => setNewReview({ ...newReview, event_id: e.target.value })}
                        className="luxury-input"
                      >
                        <option value="">General EventEase Experience</option>
                        {events.map((e) => (
                          <option key={e.id} value={e.id}>{e.title}</option>
                        ))}
                      </select>
                      <input
                        value={newReview.title}
                        onChange={(e) => setNewReview({ ...newReview, title: e.target.value })}
                        className="luxury-input"
                        placeholder="Headline"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={newReview.comment}
                      onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                      className="luxury-input mt-3"
                      placeholder="Share what made your celebration special…"
                    />
                    <button type="submit" className="btn-navy mt-3">Publish Review</button>
                  </form>

                  <div className="space-y-3">
                    {reviews.map((r) => (
                      <div key={r.id} className="rounded-2xl border border-ivory-200 p-4">
                        <div className="flex items-center justify-between">
                          <h5 className="font-serif text-xl font-semibold text-navy-900">{r.title}</h5>
                          <span className="text-sm font-bold text-gold-600">{'★'.repeat(r.rating)}</span>
                        </div>
                        <p className="mt-1 text-sm text-navy-600">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'notifications' && (
                <>
                  <div className="mb-5 flex items-center justify-between">
                    <h2 className="font-serif text-3xl font-semibold text-navy-900">Notifications</h2>
                    {unreadNotifs > 0 && (
                      <button
                        onClick={() => user && api.markAllNotificationsRead(user.id)}
                        className="text-xs font-semibold text-gold-700 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    {notifications.length === 0 ? (
                      <p className="py-10 text-center text-sm text-navy-600">All caught up!</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-2xl border p-4 ${n.is_read ? 'border-ivory-200 bg-white' : 'border-gold-300 bg-gold-100/35'}`}
                        >
                          <p className="font-semibold text-navy-900">{n.title}</p>
                          <p className="mt-1 text-sm text-navy-600">{n.message}</p>
                          <p className="mt-1.5 text-[11px] text-navy-600/70">{formatDate(n.created_at)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {tab === 'profile' && (
                <>
                  <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">My Profile</h2>
                  <form onSubmit={handleSaveProfile} className="max-w-xl space-y-4">
                    <div>
                      <label className="luxury-label">Full Name</label>
                      <input
                        value={profileForm.full_name}
                        onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                        className="luxury-input"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="luxury-label">Phone</label>
                        <input
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          className="luxury-input"
                        />
                      </div>
                      <div>
                        <label className="luxury-label">City</label>
                        <input
                          value={profileForm.city}
                          onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                          className="luxury-input"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="luxury-label">About You</label>
                      <textarea
                        rows={3}
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                        className="luxury-input"
                      />
                    </div>
                    <button type="submit" className="btn-gold">Save Profile Changes</button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <RazorpayCheckoutModal
        open={Boolean(payTarget)}
        booking={payTarget}
        onClose={() => setPayTarget(null)}
        onVerified={(res) => {
          toast.success('Payment verified!', `Invoice ${res.invoice_number} generated.`);
          setPayTarget(null);
        }}
        onError={(msg) => toast.error('Payment failed', msg)}
      />
    </div>
  );
}
