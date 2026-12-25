import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Phone, Star, X } from 'lucide-react';
import SectionHeading from '../components/SectionHeading';
import { api, subscribeDataChanges } from '../services/api';
import type { Vendor, VendorRole } from '../types';
import { formatINR, vendorRoleLabel } from '../utils/format';

const ROLE_TABS: { value: '' | VendorRole; label: string }[] = [
  { value: '', label: 'All Artisans' },
  { value: 'decorator', label: 'Decorators' },
  { value: 'caterer', label: 'Caterers' },
  { value: 'photographer', label: 'Photographers' },
  { value: 'dj', label: 'DJs' },
  { value: 'makeup_artist', label: 'Makeup Artists' },
  { value: 'event_planner', label: 'Event Planners' },
];

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [activeRole, setActiveRole] = useState<'' | VendorRole>('');
  const [selected, setSelected] = useState<Vendor | null>(null);

  useEffect(() => {
    const load = async () => {
      const cat = await api.getCatalog();
      setVendors(cat.vendors);
    };
    load();
    return subscribeDataChanges(load);
  }, []);

  const filtered = useMemo(
    () => (activeRole ? vendors.filter((v) => v.role === activeRole) : vendors),
    [vendors, activeRole]
  );

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Master Artisans"
          title="Curated Vendor Directory"
          subtitle="Every decorator, caterer, photographer, DJ, makeup artist, and planner in our roster is personally vetted for craft and poise."
        />

        {/* Role Tabs */}
        <div className="mt-10 flex flex-wrap justify-center gap-2.5">
          {ROLE_TABS.map((tab) => (
            <button
              key={tab.label}
              onClick={() => setActiveRole(tab.value)}
              className={`rounded-full px-5 py-2 text-xs font-semibold tracking-wide transition ${
                activeRole === tab.value
                  ? 'bg-navy-900 text-gold-200 shadow-luxury'
                  : 'border border-ivory-300 bg-white text-navy-700 hover:border-gold-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vendor) => (
            <div key={vendor.id} className="luxury-card group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] overflow-hidden bg-navy-900">
                <img
                  src={vendor.image_url}
                  alt={vendor.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 rounded-full bg-navy-950/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-200 backdrop-blur-sm">
                  {vendorRoleLabel(vendor.role)}
                </span>
                <span
                  className={`absolute right-4 top-4 rounded-full px-3 py-1 text-[10px] font-semibold ${
                    vendor.is_available ? 'bg-emerald-500/90 text-white' : 'bg-rose-500/90 text-white'
                  }`}
                >
                  {vendor.is_available ? 'Available' : 'Booked'}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between text-xs text-navy-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-gold-600" /> {vendor.city}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                    <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                    {vendor.rating.toFixed(1)} ({vendor.review_count})
                  </span>
                </div>

                <h3 className="mt-2 font-serif text-2xl font-semibold text-navy-900">{vendor.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-navy-600">{vendor.bio}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {vendor.specialties.map((s) => (
                    <span key={s} className="rounded-full bg-ivory-100 px-2.5 py-1 text-[10px] font-semibold text-navy-700">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-end justify-between border-t border-ivory-200 pt-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-navy-600">
                      {vendor.price_unit}
                    </p>
                    <p className="font-serif text-2xl font-semibold text-navy-900">{formatINR(vendor.price)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelected(vendor)}
                      className="rounded-full border border-navy-900/15 px-3.5 py-2 text-xs font-semibold text-navy-800 hover:border-gold-500"
                    >
                      Profile
                    </button>
                    <Link
                      to={`/booking?vendorRole=${vendor.role}&vendorId=${vendor.id}`}
                      className="rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-gold-200 transition hover:bg-gold-500 hover:text-navy-950"
                    >
                      Include
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vendor Profile Modal */}
      {selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-luxury-lg">
            <button
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-navy-950/70 p-2 text-white hover:bg-gold-500 hover:text-navy-950"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={selected.image_url} alt={selected.name} className="h-56 w-full object-cover" />
            <div className="p-7">
              <p className="eyebrow">{vendorRoleLabel(selected.role)} · {selected.city}</p>
              <h3 className="mt-1 font-serif text-3xl font-semibold text-navy-900">{selected.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-navy-700">{selected.bio}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {selected.specialties.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-full bg-ivory-100 px-3 py-1 text-xs font-medium text-navy-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-gold-600" /> {s}
                  </span>
                ))}
              </div>

              <div className="mt-5 grid gap-2 rounded-2xl bg-ivory-100 p-4 text-xs text-navy-700">
                {selected.phone && <p className="inline-flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-gold-600" /> {selected.phone}</p>}
                {selected.email && <p className="inline-flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-gold-600" /> {selected.email}</p>}
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-navy-600">{selected.price_unit}</p>
                  <p className="font-serif text-3xl font-semibold text-navy-900">{formatINR(selected.price)}</p>
                </div>
                <Link
                  to={`/booking?vendorRole=${selected.role}&vendorId=${selected.id}`}
                  className="btn-gold"
                >
                  Select in Booking
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
