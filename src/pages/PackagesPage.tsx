import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import SectionHeading from '../components/SectionHeading';
import { api, subscribeDataChanges } from '../services/api';
import type { PackageTier } from '../types';
import { formatINR } from '../utils/format';

export default function PackagesPage() {
  const [packages, setPackages] = useState<PackageTier[]>([]);

  useEffect(() => {
    const load = async () => {
      const cat = await api.getCatalog();
      setPackages(cat.packages);
    };
    load();
    return subscribeDataChanges(load);
  }, []);

  const matrixRows = [
    { label: 'Dedicated Coordinator Team', vals: ['1 Coordinator', 'Senior + 2', 'Creative Dir. + 5', '12-Person Crew'] },
    { label: 'Guest Capacity', vals: ['Up to 80', 'Up to 180', 'Up to 350', 'Up to 800'] },
    { label: 'Floral & Stage Styling', vals: ['Classic Ivory', 'Bespoke Theme', 'Architectural', 'Custom Mandap'] },
    { label: 'Photography & Film', vals: ['Optional Add-on', '1 Photo Team', 'Dual + Highlight', 'Editorial + Drone'] },
    { label: 'Culinary Curation', vals: ['Optional Add-on', 'Canapé Bar', 'Multi-Cuisine', "Chef's Tasting"] },
    { label: 'Entertainment & DJ', vals: ['Basic Audio', 'DJ Setup', 'DJ + Live Act', 'Headline Artist'] },
    { label: 'VIP Concierge & Valet', vals: ['Welcome Desk', 'Hospitality', 'VIP Lounge', 'Chauffeur Suite'] },
  ];

  return (
    <div className="min-h-screen bg-ivory-100 pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Signature Tiers"
          title="Curated Event Packages"
          subtitle="Four thoughtfully calibrated collections designed for intimate soirées, milestone galas, and royal destination celebrations."
        />

        {/* Package Cards */}
        <div className="mt-14 grid gap-7 md:grid-cols-2 xl:grid-cols-4">
          {packages.map((pkg, idx) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className={`relative flex flex-col rounded-3xl border p-7 transition ${
                pkg.is_popular
                  ? 'border-gold-400 bg-navy-950 text-white shadow-luxury-lg'
                  : 'border-ivory-300 bg-white text-navy-900 shadow-luxury'
              }`}
            >
              {pkg.is_popular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gold-gradient px-4 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-navy-950">
                  <Sparkles className="h-3 w-3" /> Most Popular
                </span>
              )}
              <p className={`text-xs font-bold uppercase tracking-[0.2em] ${pkg.is_popular ? 'text-gold-300' : 'text-gold-600'}`}>
                {pkg.name}
              </p>
              <p className="mt-3 font-serif text-4xl font-semibold">{formatINR(pkg.price)}</p>
              <p className={`mt-1 text-xs ${pkg.is_popular ? 'text-ivory-200/70' : 'text-navy-600'}`}>
                Up to {pkg.guest_limit} guests
              </p>
              <p className={`mt-4 text-sm ${pkg.is_popular ? 'text-ivory-100/85' : 'text-navy-700'}`}>
                {pkg.tagline}
              </p>

              <div className={`mt-6 border-t pt-5 ${pkg.is_popular ? 'border-white/15' : 'border-ivory-200'}`}>
                <p className={`mb-3 text-[10px] font-bold uppercase tracking-[0.18em] ${pkg.is_popular ? 'text-gold-300' : 'text-navy-600'}`}>
                  Included Features
                </p>
                <ul className="space-y-2.5 text-sm">
                  {pkg.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${pkg.is_popular ? 'text-gold-400' : 'text-gold-600'}`} />
                      <span className={pkg.is_popular ? 'text-ivory-100/90' : 'text-navy-800'}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-1.5">
                {pkg.included_services.map((s) => (
                  <span
                    key={s}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      pkg.is_popular ? 'bg-white/10 text-gold-200' : 'bg-ivory-100 text-navy-700'
                    }`}
                  >
                    {s}
                  </span>
                ))}
              </div>

              <Link
                to={`/booking?packageId=${pkg.id}`}
                className={`mt-8 w-full ${pkg.is_popular ? 'btn-gold' : 'btn-navy'}`}
              >
                Book {pkg.name} <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="luxury-card mt-20 overflow-hidden">
          <div className="border-b border-ivory-200 bg-navy-950 px-7 py-5 text-white">
            <h3 className="font-serif text-3xl font-semibold">Side-by-Side Comparison</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ivory-100 text-xs font-bold uppercase tracking-[0.14em] text-navy-800">
                <tr>
                  <th className="px-6 py-4">Feature</th>
                  <th className="px-6 py-4">Basic</th>
                  <th className="px-6 py-4">Standard</th>
                  <th className="px-6 py-4 text-gold-700">Premium</th>
                  <th className="px-6 py-4">Luxury</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {matrixRows.map((row) => (
                  <tr key={row.label} className="hover:bg-ivory-50">
                    <td className="px-6 py-4 font-semibold text-navy-900">{row.label}</td>
                    {row.vals.map((val, idx) => (
                      <td
                        key={idx}
                        className={`px-6 py-4 ${idx === 2 ? 'bg-gold-100/35 font-semibold text-navy-900' : 'text-navy-700'}`}
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
