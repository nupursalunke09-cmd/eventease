import { Link } from 'react-router-dom';
import { Calendar, Heart, MapPin, Star, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import type { EventItem } from '../types';
import { formatINR, formatShortDate } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  categoryName?: string;
  isWishlisted?: boolean;
  onToggleWishlist?: (eventId: string) => void;
}

export default function EventCard({ event, categoryName, isWishlisted, onToggleWishlist }: EventCardProps) {
  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.25 }}
      className="group luxury-card flex h-full flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-navy-900">
        <img
          src={event.image_url}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-navy-950/20" />

        {/* Category Badge */}
        {categoryName && (
          <span className="absolute left-4 top-4 rounded-full border border-gold-300/60 bg-navy-950/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-200 backdrop-blur-sm">
            {categoryName}
          </span>
        )}

        {/* Wishlist Toggle */}
        {onToggleWishlist && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleWishlist(event.id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition ${
              isWishlisted
                ? 'border-gold-400 bg-gold-500 text-navy-950'
                : 'border-white/30 bg-navy-950/55 text-white hover:border-gold-400 hover:text-gold-300'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        )}

        {/* Bottom rating & date overlay */}
        <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
            <span className="font-semibold">{event.rating.toFixed(1)}</span>
            <span className="text-white/70">({event.review_count})</span>
          </span>
          {event.event_date && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
              <Calendar className="h-3.5 w-3.5 text-gold-300" />
              {formatShortDate(event.event_date)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-4 text-xs text-navy-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-gold-600" />
            {event.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-gold-600" />
            Up to {event.max_guests}
          </span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2.5 block">
          <h3 className="font-serif text-2xl font-semibold leading-snug text-navy-900 transition-colors group-hover:text-gold-700">
            {event.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-navy-600">
          {event.short_description}
        </p>

        <div className="mt-auto flex items-end justify-between border-t border-ivory-200 pt-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-navy-600">Starting From</p>
            <p className="font-serif text-2xl font-semibold text-navy-900">{formatINR(event.base_price)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event.id}`}
              className="rounded-full border border-navy-900/15 px-3.5 py-2 text-xs font-semibold text-navy-800 transition hover:border-gold-500"
            >
              Details
            </Link>
            <Link
              to={`/booking?eventId=${event.id}`}
              className="rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-gold-200 transition hover:bg-gold-500 hover:text-navy-950"
            >
              Book
            </Link>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
