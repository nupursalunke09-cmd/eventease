import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Camera,
  Check,
  Crown,
  Flower2,
  Mail,
  MapPin,
  Music,
  Phone,
  Search,
  Sparkles,
  Star,
  UtensilsCrossed,
  Calendar,
} from 'lucide-react';
import EventCard from '../components/EventCard';
import SectionHeading from '../components/SectionHeading';
import { CITIES, IMG } from '../data/seedData';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type { Category, EventItem, PackageTier, Review, WishlistItem } from '../types';
import { formatINR } from '../utils/format';

const SERVICES = [
  { icon: Crown, title: 'Bespoke Planning', desc: 'Dedicated creative directors coordinating every itinerary, guest touchpoint, and luxury venue detail.' },
  { icon: Flower2, title: 'Floral & Scenography', desc: 'Architectural floral installations, imported orchids, velvet drapery, and candlelit tablescapes.' },
  { icon: UtensilsCrossed, title: 'Culinary Curation', desc: 'Michelin-inspired tasting menus, royal Indian banquets, live grazing stations, and mixology bars.' },
  { icon: Camera, title: 'Editorial Cinema', desc: 'Timeless photography collectives, aerial drone coverage, and same-day heirloom highlight reels.' },
  { icon: Music, title: 'Live Entertainment', desc: 'Headline DJs, orchestral string ensembles, acoustic trios, and concert-grade sound engineering.' },
  { icon: Award, title: 'VIP Hospitality', desc: 'White-glove concierge desks, private valet fleets, heritage guest suites, and seamless logistics.' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [packages, setPackages] = useState<PackageTier[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);

  // Hero Search State
  const [searchCat, setSearchCat] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [searchDate, setSearchDate] = useState('');

  // Contact Inquiry State
  const [inquiry, setInquiry] = useState({ name: '', email: '', phone: '', eventType: 'Wedding', message: '' });

  useEffect(() => {
    const load = async () => {
      const catData = await api.getCatalog();
      setCategories(catData.categories);
      setEvents(catData.events.filter((e) => e.status === 'published'));
      setPackages(catData.packages);
      setReviews(catData.reviews.filter((r) => r.is_approved));
      if (user) {
        setWishlist(await api.getWishlist(user.id));
      } else {
        setWishlist([]);
      }
    };
    load();
    return subscribeDataChanges(load);
  }, [user]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchCat) qs.set('category', searchCat);
    if (searchCity) qs.set('city', searchCity);
    if (searchDate) qs.set('date', searchDate);
    navigate(`/events?${qs.toString()}`);
  };

  const handleToggleWishlist = async (eventId: string) => {
    if (!user) {
      toast.info('Sign in to save', 'Create a free account to curate your event wishlist.');
      navigate('/login');
      return;
    }
    const added = await api.toggleWishlist(user.id, eventId);
    toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiry.name.trim() || !inquiry.email.includes('@')) {
      toast.error('Incomplete inquiry', 'Please provide your name and a valid email address.');
      return;
    }
    toast.success('Concierge Inquiry Received', 'Our senior event director will contact you within 2 hours.');
    setInquiry({ name: '', email: '', phone: '', eventType: 'Wedding', message: '' });
  };

  const featuredEvents = events.filter((e) => e.is_featured).slice(0, 6);
  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const wishlistSet = new Set(wishlist.map((w) => w.event_id));

  return (
    <div className="bg-ivory-100">
      {/* 1. HERO SECTION */}
      <section className="relative flex min-h-[94vh] items-center overflow-hidden bg-navy-950 pt-20">
        <motion.img
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
          src={IMG.heroGala}
          alt="Luxury grand ballroom wedding reception curated by EventEase"
          className="absolute inset-0 h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-950/55 to-navy-950/90" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-navy-950/50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              Curating Timeless Luxury Since 2016
            </div>

            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.06] text-white sm:text-6xl lg:text-7xl">
              Crafting Celebrations <br />
              <span className="italic text-gold-300">Worthy of Forever</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-ivory-100/85 sm:text-lg">
              From royal palace weddings and milestone soirées to executive global summits, EventEase brings
              together India&apos;s finest venues, artisans, and transparent booking precision.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/booking" className="btn-gold">
                Plan Your Event <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/events" className="btn-outline-gold">
                Explore Collections
              </Link>
            </div>
          </motion.div>

          {/* Search Bar Overlay */}
          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-14 grid gap-3 rounded-3xl border border-gold-300/40 bg-white/95 p-4 shadow-luxury-lg backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4 lg:p-5"
          >
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-navy-600">
                Event Category
              </label>
              <select
                value={searchCat}
                onChange={(e) => setSearchCat(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-sm font-medium text-navy-900 outline-none focus:border-gold-500"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-navy-600">
                City / Destination
              </label>
              <select
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-sm font-medium text-navy-900 outline-none focus:border-gold-500"
              >
                <option value="">Any Destination</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.16em] text-navy-600">
                Preferred Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gold-600" />
                <input
                  type="date"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 py-2.5 pl-9 pr-3 text-sm font-medium text-navy-900 outline-none focus:border-gold-500"
                />
              </div>
            </div>

            <div className="flex items-end">
              <button type="submit" className="btn-navy w-full !rounded-xl !py-3">
                <Search className="h-4 w-4 text-gold-300" />
                Search Events
              </button>
            </div>
          </motion.form>

          {/* Trust stats strip */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            {[
              { value: '1,200+', label: 'Celebrations Produced' },
              { value: '98%', label: 'Client Delight Rating' },
              { value: '65+', label: 'Heritage Venues' },
              { value: '24/7', label: 'Concierge Support' },
            ].map((s) => (
              <div key={s.label}>
                <p className="font-serif text-3xl font-semibold text-gold-300 sm:text-4xl">{s.value}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-ivory-200/75">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. POPULAR EVENT CATEGORIES (ALL 9) */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Curated Occasions"
          title="Signature Event Categories"
          subtitle="Every milestone deserves a distinct aesthetic, rhythm, and emotional resonance. Explore our nine signature collections."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.04 }}
            >
              <Link
                to={`/events?category=${cat.slug}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl border border-gold-300/30 bg-navy-900 shadow-luxury"
              >
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="font-serif text-2xl font-semibold text-white group-hover:text-gold-200">
                        {cat.name}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-ivory-200/80">{cat.description}</p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-300/60 bg-navy-950/50 text-gold-300 transition group-hover:bg-gold-500 group-hover:text-navy-950">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. FEATURED EVENTS */}
      <section className="bg-ivory-200/65 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              align="left"
              eyebrow="Editor's Picks"
              title="Featured Experiences"
              subtitle="Ready-to-customize signature productions crafted at India's most celebrated heritage palaces, rooftops, and waterfront pavilions."
            />
            <Link to="/events" className="btn-outline-navy shrink-0">
              View All Events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                categoryName={categoryMap[ev.category_id]}
                isWishlisted={wishlistSet.has(ev.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. POPULAR PACKAGES */}
      <section className="bg-navy-950 py-24 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            light
            eyebrow="Tailored Tiers"
            title="EventEase Packages"
            subtitle="Transparent luxury pricing crafted around guest scale, production artistry, and white-glove service."
          />

          <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {packages.map((pkg) => (
              <motion.div
                key={pkg.id}
                whileHover={{ y: -6 }}
                className={`relative flex flex-col rounded-3xl border p-7 transition ${
                  pkg.is_popular
                    ? 'border-gold-400 bg-gradient-to-b from-navy-800 to-navy-900 shadow-gold'
                    : 'border-white/10 bg-navy-900/70'
                }`}
              >
                {pkg.is_popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gold-gradient px-4 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-navy-950">
                    Most Requested
                  </span>
                )}
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">{pkg.name}</p>
                <p className="mt-3 font-serif text-4xl font-semibold text-white">{formatINR(pkg.price)}</p>
                <p className="mt-1 text-xs text-ivory-200/65">Up to {pkg.guest_limit} guests</p>
                <p className="mt-4 text-sm text-ivory-200/80">{pkg.tagline}</p>

                <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-ivory-100/85">
                  {pkg.features.slice(0, 5).map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  to={`/booking?packageId=${pkg.id}`}
                  className={`mt-8 w-full ${pkg.is_popular ? 'btn-gold' : 'btn-outline-gold'}`}
                >
                  Select {pkg.name}
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link to="/packages" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300 hover:text-gold-200">
              Compare All Package Features <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. OUR SERVICES */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="End-to-End Atelier"
          title="Our Bespoke Services"
          subtitle="Every vendor, artisan, and production specialist operates under one unified EventEase creative standard."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => {
            const Icon = svc.icon;
            return (
              <div key={svc.title} className="luxury-card group p-7 hover:border-gold-400">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-300 transition group-hover:bg-gold-gradient group-hover:text-navy-950">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-navy-900">{svc.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-navy-600">{svc.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Link to="/vendors" className="btn-navy">
            Meet Our Curated Vendors <ArrowRight className="h-4 w-4 text-gold-300" />
          </Link>
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="bg-ivory-200/70 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Client Stories"
            title="Reflections of Delight"
            subtitle="Words from families, couples, and executive leaders who entrusted EventEase with their defining moments."
          />

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {reviews.slice(0, 4).map((rev) => (
              <div key={rev.id} className="luxury-card flex flex-col p-6">
                <div className="flex gap-1 text-gold-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <h4 className="mt-4 font-serif text-xl font-semibold text-navy-900">{rev.title}</h4>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-600">&ldquo;{rev.comment}&rdquo;</p>
                <p className="mt-5 border-t border-ivory-200 pt-4 text-xs font-semibold uppercase tracking-[0.12em] text-navy-800">
                  {rev.author_name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACT & CONCIERGE SECTION */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[2rem] border border-gold-300/40 bg-navy-950 shadow-luxury-lg">
          <div className="grid lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-5 lg:p-14">
              <div className="eyebrow text-gold-300">
                <Sparkles className="h-3.5 w-3.5" /> Speak With Us
              </div>
              <h2 className="mt-3 font-serif text-4xl font-semibold text-white">
                Begin Your Celebration Story
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ivory-200/80">
                Share your vision, preferred destination, or date. Our private concierge team responds with tailored
                moodboards and venue availability within hours.
              </p>

              <div className="mt-8 space-y-4 text-sm text-ivory-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-gold-300">
                    <Phone className="h-4 w-4" />
                  </div>
                  <span>+91 22 6800 4500</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-gold-300">
                    <Mail className="h-4 w-4" />
                  </div>
                  <span>concierge@eventease.in</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-gold-300">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <span>Nariman Point, Mumbai · Udaipur · Delhi · Bengaluru</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleInquiry} className="bg-white p-8 sm:p-12 lg:col-span-7 lg:p-14">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="luxury-label">Your Name</label>
                  <input
                    required
                    value={inquiry.name}
                    onChange={(e) => setInquiry({ ...inquiry, name: e.target.value })}
                    className="luxury-input"
                    placeholder="e.g. Priya Deshmukh"
                  />
                </div>
                <div>
                  <label className="luxury-label">Email Address</label>
                  <input
                    required
                    type="email"
                    value={inquiry.email}
                    onChange={(e) => setInquiry({ ...inquiry, email: e.target.value })}
                    className="luxury-input"
                    placeholder="priya@example.com"
                  />
                </div>
                <div>
                  <label className="luxury-label">Phone Number</label>
                  <input
                    value={inquiry.phone}
                    onChange={(e) => setInquiry({ ...inquiry, phone: e.target.value })}
                    className="luxury-input"
                    placeholder="+91 98201 00000"
                  />
                </div>
                <div>
                  <label className="luxury-label">Event Type</label>
                  <select
                    value={inquiry.eventType}
                    onChange={(e) => setInquiry({ ...inquiry, eventType: e.target.value })}
                    className="luxury-input"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-5">
                <label className="luxury-label">Tell Us About Your Vision</label>
                <textarea
                  rows={4}
                  value={inquiry.message}
                  onChange={(e) => setInquiry({ ...inquiry, message: e.target.value })}
                  className="luxury-input resize-none"
                  placeholder="Guest count, ideal dates, venue style, or special requests…"
                />
              </div>
              <button type="submit" className="btn-gold mt-6 w-full sm:w-auto">
                Request Concierge Consultation <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
