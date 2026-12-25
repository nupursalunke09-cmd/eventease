import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Heart, MapPin, ShieldCheck, Star, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api, subscribeDataChanges } from '../services/api';
import type { Category, EventItem, Review, Venue } from '../types';
import { formatDate, formatINR } from '../utils/format';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState('');
  const [isWishlisted, setIsWishlisted] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  useEffect(() => {
    const load = async () => {
      const cat = await api.getCatalog();
      const found = cat.events.find((e) => e.id === id || e.slug === id) || null;
      setEvent(found);
      if (found) {
        setActiveImage((prev) => prev || found.image_url);
        setCategory(cat.categories.find((c) => c.id === found.category_id) || null);
        setVenue(cat.venues.find((v) => v.id === found.venue_id) || null);
        setReviews(cat.reviews.filter((r) => r.event_id === found.id && r.is_approved));
        if (user) {
          const wl = await api.getWishlist(user.id);
          setIsWishlisted(wl.some((w) => w.event_id === found.id));
        }
      }
    };
    load();
    return subscribeDataChanges(load);
  }, [id, user]);

  if (!event) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-28 text-center">
        <h2 className="font-serif text-4xl font-semibold text-navy-900">Experience Not Found</h2>
        <p className="mt-2 text-sm text-navy-600">This event may have been archived or moved.</p>
        <Link to="/events" className="btn-navy mt-6">Back to Events</Link>
      </div>
    );
  }

  const gallery = event.gallery_images?.length ? event.gallery_images : [event.image_url];

  const handleToggleWishlist = async () => {
    if (!user) {
      toast.info('Sign in to save', 'Log in to save experiences to your wishlist.');
      navigate('/login');
      return;
    }
    const added = await api.toggleWishlist(user.id, event.id);
    setIsWishlisted(added);
    toast.success(added ? 'Added to wishlist' : 'Removed from wishlist');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please sign in', 'Sign in to leave a verified client review.');
      navigate('/login');
      return;
    }
    if (!reviewForm.comment.trim()) {
      toast.error('Review required', 'Please share a few words about your experience.');
      return;
    }
    await api.addReview({
      user_id: user.id,
      event_id: event.id,
      author_name: user.full_name,
      rating: reviewForm.rating,
      title: reviewForm.title.trim() || 'Exceptional Celebration',
      comment: reviewForm.comment.trim(),
    });
    setReviewForm({ rating: 5, title: '', comment: '' });
    toast.success('Thank you!', 'Your review has been published.');
  };

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/events" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-navy-700 hover:text-gold-700">
          <ArrowLeft className="h-4 w-4" /> Back to Events
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          {/* Left Gallery & Story */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-3xl border border-gold-300/40 bg-navy-900 shadow-luxury">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img src={activeImage || event.image_url} alt={event.title} className="h-full w-full object-cover" />
              </div>
              {gallery.length > 1 && (
                <div className="flex gap-3 overflow-x-auto bg-navy-950 p-3">
                  {gallery.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(img)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        (activeImage || event.image_url) === img ? 'border-gold-400' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`Gallery ${i + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-3">
                {category && (
                  <span className="rounded-full bg-navy-900 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
                    {category.name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-navy-900">
                  <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                  {event.rating.toFixed(1)} ({event.review_count + reviews.length} reviews)
                </span>
              </div>

              <h1 className="mt-4 font-serif text-4xl font-semibold text-navy-900 sm:text-5xl">{event.title}</h1>

              <div className="mt-4 flex flex-wrap gap-5 text-sm text-navy-600">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gold-600" /> {event.location || event.city}</span>
                <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-gold-600" /> Up to {event.max_guests} guests</span>
                <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-gold-600" /> Next open date: {formatDate(event.event_date)}</span>
              </div>

              <div className="luxury-card mt-8 p-7">
                <h2 className="font-serif text-2xl font-semibold text-navy-900">Experience Overview</h2>
                <p className="mt-3 text-sm leading-relaxed text-navy-700 sm:text-base">{event.description}</p>

                <h3 className="mt-7 font-serif text-xl font-semibold text-navy-900">Signature Highlights</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {event.highlights.map((h) => (
                    <div key={h} className="flex items-center gap-2.5 rounded-xl bg-ivory-100 px-4 py-3 text-sm font-medium text-navy-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-600" />
                      {h}
                    </div>
                  ))}
                </div>
              </div>

              {venue && (
                <div className="luxury-card mt-6 p-7">
                  <div className="flex flex-col gap-5 sm:flex-row">
                    <img src={venue.image_url} alt={venue.name} className="h-36 w-full rounded-2xl object-cover sm:w-48" />
                    <div>
                      <p className="eyebrow">Signature Venue</p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold text-navy-900">{venue.name}</h3>
                      <p className="mt-1 text-xs text-navy-600">{venue.address}</p>
                      <p className="mt-2.5 text-sm text-navy-700">{venue.description}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {venue.amenities.map((a) => (
                          <span key={a} className="rounded-full border border-ivory-300 bg-ivory-50 px-3 py-1 text-[11px] font-medium text-navy-700">
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Reviews */}
              <div className="luxury-card mt-6 p-7">
                <h2 className="font-serif text-2xl font-semibold text-navy-900">Client Reviews</h2>
                {reviews.length > 0 ? (
                  <div className="mt-5 space-y-4">
                    {reviews.map((r) => (
                      <div key={r.id} className="rounded-2xl border border-ivory-200 bg-ivory-50 p-5">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-navy-900">{r.author_name}</p>
                          <div className="flex gap-0.5 text-gold-500">
                            {Array.from({ length: r.rating }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="mt-1 font-serif text-lg font-semibold text-navy-800">{r.title}</p>
                        <p className="mt-1 text-sm text-navy-600">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-navy-600">Be the first to review this curated experience.</p>
                )}

                <form onSubmit={handleReviewSubmit} className="mt-7 border-t border-ivory-200 pt-6">
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-navy-800">Share Your Experience</h3>
                  <div className="mt-3 flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                        className="p-1"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star className={`h-5 w-5 ${star <= reviewForm.rating ? 'fill-gold-500 text-gold-500' : 'text-ivory-300'}`} />
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                      className="luxury-input"
                      placeholder="Headline (e.g. Truly unforgettable)"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    className="luxury-input mt-3"
                    placeholder="Write your thoughts about the venue, service, or production…"
                  />
                  <button type="submit" className="btn-navy mt-3">Submit Review</button>
                </form>
              </div>
            </div>
          </div>

          {/* Right Sticky Booking Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl border border-gold-300/50 bg-navy-950 p-7 text-white shadow-luxury-lg">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">Investment Starting From</p>
              <p className="mt-2 font-serif text-5xl font-semibold text-white">{formatINR(event.base_price)}</p>
              <p className="mt-1 text-xs text-ivory-200/70">Customize venue, package, catering &amp; vendors live</p>

              <div className="mt-6 space-y-3 border-y border-white/10 py-5 text-sm text-ivory-100">
                <div className="flex justify-between">
                  <span className="text-ivory-200/70">Destination</span>
                  <span className="font-semibold">{event.city}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ivory-200/70">Capacity</span>
                  <span className="font-semibold">Up to {event.max_guests} guests</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ivory-200/70">Availability</span>
                  <span className="font-semibold text-emerald-400">Open for Booking</span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <Link to={`/booking?eventId=${event.id}`} className="btn-gold w-full">
                  Book Now &amp; Customize
                </Link>
                <button
                  onClick={handleToggleWishlist}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-gold-400/50 py-3 text-sm font-semibold text-gold-200 transition hover:bg-white/10"
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-gold-400 text-gold-400' : ''}`} />
                  {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                </button>
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-white/5 p-4 text-xs text-ivory-200/80">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>Date-lock protection prevents double bookings. Verified Razorpay test payments &amp; instant PDF invoices.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
