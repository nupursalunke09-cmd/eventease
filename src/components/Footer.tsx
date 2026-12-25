import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, Phone, Send, Sparkles } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';

export default function Footer() {
  const [email, setEmail] = useState('');
  const toast = useToast();

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('Invalid email', 'Please enter a valid email address.');
      return;
    }
    toast.success('Welcome to the Atelier', 'You are subscribed to seasonal EventEase privileges.');
    setEmail('');
  };

  return (
    <footer className="relative bg-navy-950 text-ivory-200">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-gold-500/60 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/60 bg-navy-900">
                <Sparkles className="h-5 w-5 text-gold-300" />
              </div>
              <div>
                <span className="font-serif text-3xl font-semibold text-white">
                  Event<span className="text-gold-400">Ease</span>
                </span>
                <p className="text-[9px] uppercase tracking-[0.26em] text-gold-300/80">
                  Luxury Celebrations
                </p>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory-200/75">
              India&apos;s premier bespoke event management and booking house—curating palace weddings,
              executive summits, private soirées, and milestone celebrations with timeless artistry.
            </p>
            <div className="mt-6 flex items-center gap-3 text-xs text-gold-200">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-500/10 px-3 py-1.5">
                <Instagram className="h-3.5 w-3.5" /> @eventease.atelier
              </span>
            </div>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-2">
            <h4 className="font-serif text-lg font-semibold text-gold-200">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory-200/75">
              <li><Link to="/events" className="transition hover:text-gold-300">All Events</Link></li>
              <li><Link to="/packages" className="transition hover:text-gold-300">Luxury Packages</Link></li>
              <li><Link to="/vendors" className="transition hover:text-gold-300">Curated Vendors</Link></li>
              <li><Link to="/booking" className="transition hover:text-gold-300">Plan &amp; Book</Link></li>
              <li><Link to="/events?category=wedding" className="transition hover:text-gold-300">Royal Weddings</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h4 className="font-serif text-lg font-semibold text-gold-200">Concierge</h4>
            <ul className="mt-4 space-y-3 text-sm text-ivory-200/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>Marine Drive Atelier, Nariman Point, Mumbai 400021</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <a href="tel:+912268004500" className="hover:text-gold-300">+91 22 6800 4500</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                <a href="mailto:concierge@eventease.in" className="hover:text-gold-300">concierge@eventease.in</a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3">
            <h4 className="font-serif text-lg font-semibold text-gold-200">Private Invitations</h4>
            <p className="mt-3 text-xs leading-relaxed text-ivory-200/70">
              Receive seasonal venue previews, editorial lookbooks, and member privilege codes.
            </p>
            <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full rounded-full border border-gold-400/30 bg-navy-900 px-4 py-2.5 text-xs text-white placeholder:text-ivory-200/40 outline-none focus:border-gold-400"
              />
              <button
                type="submit"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-gradient text-navy-950 transition hover:brightness-110"
                aria-label="Subscribe"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-ivory-200/55 sm:flex-row">
          <p>© {new Date().getFullYear()} EventEase Hospitality Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-gold-300">Client Portal</Link>
            <Link to="/dashboard/organizer" className="hover:text-gold-300">Organizer Studio</Link>
            <Link to="/dashboard/admin" className="hover:text-gold-300">Admin Console</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
