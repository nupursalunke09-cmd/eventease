import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarPlus, Check, Edit3, Trash2, Upload, Users, Wallet, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type { Booking, Category, EventItem, EventStatus, Venue } from '../types';
import { formatDate, formatINR, statusBadgeClass } from '../utils/format';

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<'overview' | 'events' | 'requests' | 'customers'>('overview');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [uploading, setUploading] = useState(false);

  const [editing, setEditing] = useState<Partial<EventItem> | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [cat, bkgs] = await Promise.all([
        api.getCatalog(),
        api.getBookings(user.role === 'admin' ? undefined : { organizerId: user.id }),
      ]);
      setCategories(cat.categories);
      setVenues(cat.venues);
      setEvents(user.role === 'admin' ? cat.events : cat.events.filter((e) => e.organizer_id === user.id || !e.organizer_id));
      setBookings(bkgs);
    };
    load();
    return subscribeDataChanges(load);
  }, [user]);

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed' || b.status === 'completed');
    const earnings = confirmed.reduce((sum, b) => sum + b.total_amount, 0);
    const customers = new Set(bookings.map((b) => b.customer_email)).size;
    return { totalEvents: events.length, requests: bookings.length, confirmed: confirmed.length, earnings, customers };
  }, [events, bookings]);

  const chartData = useMemo(
    () =>
      events.slice(0, 6).map((e) => ({
        name: e.title.split(' ').slice(0, 2).join(' '),
        bookings: bookings.filter((b) => b.event_id === e.id).length || e.booked_count,
      })),
    [events, bookings]
  );

  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true);
      const url = await api.uploadEventImage(file);
      setEditing((prev) => (prev ? { ...prev, image_url: url } : prev));
      toast.success('Image uploaded', 'Ready to publish with your event.');
    } catch (err) {
      toast.error('Upload failed', (err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title || !editing.category_id || !editing.city || !editing.base_price) {
      toast.error('Missing fields', 'Title, category, city, and base price are required.');
      return;
    }
    await api.saveEvent({
      ...editing,
      organizer_id: editing.organizer_id || user?.id,
      title: editing.title,
      category_id: editing.category_id,
      city: editing.city,
      base_price: Number(editing.base_price),
    });
    toast.success(editing.id ? 'Event updated' : 'Event created');
    setEditing(null);
  };

  const openNewEvent = () => {
    setEditing({
      title: '',
      category_id: categories[0]?.id || '',
      venue_id: venues[0]?.id || '',
      city: 'Mumbai',
      location: '',
      base_price: 250000,
      max_guests: 250,
      image_url: '/images/hero-gala.jpg',
      short_description: '',
      description: '',
      status: 'published',
      is_featured: false,
    });
    setTab('events');
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-navy-950 p-7 text-white shadow-luxury-lg sm:p-9">
          <div>
            <p className="eyebrow text-gold-300">Organizer Studio</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold">Event Production Console</h1>
            <p className="mt-1 text-sm text-ivory-200/75">Manage events, upload media, approve requests, and track earnings.</p>
          </div>
          <button onClick={openNewEvent} className="btn-gold">
            <CalendarPlus className="h-4 w-4" /> Add New Event
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Managed Events', value: stats.totalEvents, icon: Edit3 },
            { label: 'Booking Requests', value: stats.requests, icon: Check },
            { label: 'Unique Customers', value: stats.customers, icon: Users },
            { label: 'Total Earnings', value: formatINR(stats.earnings), icon: Wallet },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="luxury-card flex items-center justify-between p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-navy-600">{k.label}</p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-navy-900">{k.value}</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-300">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2">
          {(['overview', 'events', 'requests', 'customers'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-widest transition ${
                tab === t ? 'bg-navy-900 text-gold-200' : 'border border-ivory-300 bg-white text-navy-700 hover:border-gold-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="luxury-card mt-5 p-6 sm:p-8">
          {tab === 'overview' && (
            <div>
              <h2 className="font-serif text-3xl font-semibold text-navy-900">Booking Performance by Event</h2>
              <div className="mt-6 h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2D6C2" />
                    <XAxis dataKey="name" tick={{ fill: '#0B1B34', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#0B1B34', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="bookings" fill="#C9A45C" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-navy-900">Manage Events</h2>
                <button onClick={openNewEvent} className="btn-navy !py-2 !text-xs">
                  <CalendarPlus className="h-4 w-4" /> New Event
                </button>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {events.map((ev) => (
                  <div key={ev.id} className="overflow-hidden rounded-2xl border border-ivory-200 bg-white">
                    <div className="relative h-40">
                      <img src={ev.image_url} alt={ev.title} className="h-full w-full object-cover" />
                      <span className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(ev.status)}`}>
                        {ev.status}
                      </span>
                    </div>
                    <div className="p-4">
                      <h4 className="font-serif text-xl font-semibold text-navy-900">{ev.title}</h4>
                      <p className="text-xs text-navy-600">{ev.city} · {formatINR(ev.base_price)} · Max {ev.max_guests}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={() => setEditing(ev)}
                          className="rounded-full border border-navy-900/15 px-3.5 py-1.5 text-xs font-semibold text-navy-800 hover:border-gold-500"
                        >
                          Edit
                        </button>
                        <select
                          value={ev.status}
                          onChange={(e) => api.saveEvent({ ...ev, status: e.target.value as EventStatus })}
                          className="rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-xs font-semibold text-navy-800"
                        >
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                          <option value="sold_out">Sold Out</option>
                        </select>
                        <button
                          onClick={async () => {
                            if (window.confirm(`Delete "${ev.title}"?`)) {
                              await api.deleteEvent(ev.id);
                              toast.info('Event deleted');
                            }
                          }}
                          className="ml-auto rounded-full p-1.5 text-rose-600 hover:bg-rose-50"
                          aria-label="Delete event"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div className="overflow-x-auto">
              <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Booking Requests</h2>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Event &amp; Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-gold-700">{b.booking_code}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{b.event_title}</p>
                        <p className="text-xs text-navy-600">{b.customer_name} · {b.guests} guests</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{formatDate(b.event_date)}</td>
                      <td className="px-4 py-3 font-semibold">{formatINR(b.total_amount)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(b.status)}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          {b.status === 'pending' && (
                            <button
                              onClick={() => api.updateBookingStatus(b.id, 'confirmed').then(() => toast.success('Booking confirmed'))}
                              className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                            >
                              Approve
                            </button>
                          )}
                          {b.status === 'confirmed' && (
                            <button
                              onClick={() => api.updateBookingStatus(b.id, 'completed').then(() => toast.success('Marked completed'))}
                              className="rounded-full bg-navy-900 px-3 py-1 text-[11px] font-semibold text-gold-200"
                            >
                              Complete
                            </button>
                          )}
                          {b.status !== 'cancelled' && (
                            <button
                              onClick={() => api.updateBookingStatus(b.id, 'cancelled').then(() => toast.info('Booking cancelled'))}
                              className="rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'customers' && (
            <div className="overflow-x-auto">
              <h2 className="mb-5 font-serif text-3xl font-semibold text-navy-900">Customers</h2>
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-wider text-navy-700">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Event Booked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-semibold text-navy-900">{b.customer_name}</td>
                      <td className="px-4 py-3 text-navy-600">{b.customer_email}</td>
                      <td className="px-4 py-3 text-navy-600">{b.customer_phone}</td>
                      <td className="px-4 py-3 text-xs">{b.event_title}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Event Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEvent}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-7 shadow-luxury-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-3xl font-semibold text-navy-900">
                {editing.id ? 'Edit Event' : 'Create New Event'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-2 hover:bg-ivory-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="luxury-label">Event Title *</label>
                <input
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="luxury-label">Category *</label>
                <select
                  value={editing.category_id || ''}
                  onChange={(e) => setEditing({ ...editing, category_id: e.target.value })}
                  className="luxury-input"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="luxury-label">City *</label>
                <input
                  required
                  value={editing.city || ''}
                  onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="luxury-label">Base Price (INR) *</label>
                <input
                  type="number"
                  required
                  value={editing.base_price || 0}
                  onChange={(e) => setEditing({ ...editing, base_price: Number(e.target.value) })}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="luxury-label">Max Guests</label>
                <input
                  type="number"
                  value={editing.max_guests || 200}
                  onChange={(e) => setEditing({ ...editing, max_guests: Number(e.target.value) })}
                  className="luxury-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="luxury-label">Event Image (Upload or URL)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={editing.image_url || ''}
                    onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                    className="luxury-input flex-1"
                    placeholder="/images/hero-gala.jpg"
                  />
                  <label className="btn-outline-navy cursor-pointer !py-2.5 !text-xs">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading…' : 'Upload File'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="luxury-label">Description</label>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="luxury-input"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="btn-outline-navy">Cancel</button>
              <button type="submit" className="btn-gold">Save Event</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
