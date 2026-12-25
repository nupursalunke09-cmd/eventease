import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import EventCard from '../components/EventCard';
import SectionHeading from '../components/SectionHeading';
import { CITIES } from '../data/seedData';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type { Category, EventItem, WishlistItem } from '../types';
import { formatINR } from '../utils/format';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [maxPrice, setMaxPrice] = useState<number>(600000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  useEffect(() => {
    const load = async () => {
      const data = await api.getCatalog();
      setCategories(data.categories);
      setEvents(data.events.filter((e) => e.status === 'published'));
      if (user) setWishlist(await api.getWishlist(user.id));
    };
    load();
    return subscribeDataChanges(load);
  }, [user]);

  useEffect(() => {
    setCategorySlug(searchParams.get('category') || '');
    setCity(searchParams.get('city') || '');
  }, [searchParams]);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    return events
      .filter((e) => {
        if (categorySlug && categoryMap[e.category_id]?.slug !== categorySlug) return false;
        if (city && e.city.toLowerCase() !== city.toLowerCase()) return false;
        if (e.base_price > maxPrice) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          const hay = `${e.title} ${e.short_description} ${e.city} ${categoryMap[e.category_id]?.name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.base_price - b.base_price;
        if (sortBy === 'price-desc') return b.base_price - a.base_price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return Number(b.is_featured) - Number(a.is_featured);
      });
  }, [events, categorySlug, city, maxPrice, query, sortBy, categoryMap]);

  const wishlistSet = new Set(wishlist.map((w) => w.event_id));

  const handleToggleWishlist = async (eventId: string) => {
    if (!user) {
      toast.info('Sign in required', 'Please sign in to save events to your wishlist.');
      navigate('/login');
      return;
    }
    const added = await api.toggleWishlist(user.id, eventId);
    toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
  };

  const resetFilters = () => {
    setQuery('');
    setCategorySlug('');
    setCity('');
    setMaxPrice(600000);
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      {/* Banner Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Discover Experiences"
          title="Curated Event Portfolio"
          subtitle="Browse our signature celebration concepts across nine event categories and filter by city, occasion, or investment tier."
        />

        {/* Filter Bar */}
        <div className="luxury-card mt-12 p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search weddings, venues, cities…"
                className="luxury-input pl-10"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="luxury-input"
              >
                <option value="">All Cities</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-navy-700">
                <span>Max Budget</span>
                <span className="text-gold-700">{formatINR(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={100000}
                max={600000}
                step={25000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-ivory-300 accent-gold-500"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="luxury-input"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>

            <div className="flex items-center justify-end lg:col-span-1">
              <button
                onClick={resetFilters}
                title="Reset filters"
                className="flex h-11 w-full items-center justify-center gap-1 rounded-xl border border-ivory-300 text-xs font-semibold text-navy-700 transition hover:border-gold-500 hover:bg-ivory-50"
              >
                <X className="h-4 w-4" />
                <span className="lg:hidden">Clear Filters</span>
              </button>
            </div>
          </div>

          {/* Category Chips */}
          <div className="mt-5 flex flex-wrap gap-2 border-t border-ivory-200 pt-4">
            <button
              onClick={() => {
                setCategorySlug('');
                searchParams.delete('category');
                setSearchParams(searchParams);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                !categorySlug
                  ? 'bg-navy-900 text-gold-200'
                  : 'border border-ivory-300 bg-white text-navy-700 hover:border-gold-500'
              }`}
            >
              All ({events.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setCategorySlug(cat.slug);
                  searchParams.set('category', cat.slug);
                  setSearchParams(searchParams);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  categorySlug === cat.slug
                    ? 'bg-gold-gradient text-navy-950 shadow-gold'
                    : 'border border-ivory-300 bg-white text-navy-700 hover:border-gold-500'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Result Count */}
        <div className="mt-8 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-navy-600">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-gold-600" />
            Showing {filtered.length} {filtered.length === 1 ? 'experience' : 'experiences'}
          </span>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                categoryName={categoryMap[ev.category_id]?.name}
                isWishlisted={wishlistSet.has(ev.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="luxury-card mt-10 flex flex-col items-center py-20 text-center">
            <p className="font-serif text-3xl font-semibold text-navy-900">No Matching Events Found</p>
            <p className="mt-2 max-w-md text-sm text-navy-600">
              Try widening your budget range, clearing your destination filter, or exploring a custom booking.
            </p>
            <button onClick={resetFilters} className="btn-gold mt-6">Reset All Filters</button>
          </div>
        )}
      </div>
    </div>
  );
}
