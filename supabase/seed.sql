-- ============================================================
-- EventEase — Seed Data for Categories, Packages, Venues,
-- Vendors, Events, and Coupons
-- ============================================================

-- 1. CATEGORIES (9 Event Categories)
INSERT INTO public.categories (name, slug, description, image_url, icon_name, sort_order) VALUES
  ('Wedding', 'wedding', 'Royal palace weddings, destination ceremonies, and bespoke bridal couture productions.', '/images/wedding-royal.jpg', 'Heart', 1),
  ('Birthday', 'birthday', 'Milestone rooftop soirées, curated private dinners, and thematic celebrations.', 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80', 'Cake', 2),
  ('Engagement', 'engagement', 'Enchanting garden ring ceremonies, champagne receptions, and floral proposals.', '/images/engagement-garden.jpg', 'Gem', 3),
  ('Anniversary', 'anniversary', 'Intimate candlelit jubilees, silver & golden gala evenings, and vow renewals.', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80', 'Sparkles', 4),
  ('Corporate Events', 'corporate-events', 'Executive summits, black-tie award galas, product launches, and leadership retreats.', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80', 'Briefcase', 5),
  ('Concerts', 'concerts', 'Orchestral nights, acoustic amphitheatre showcases, and high-production live stages.', '/images/concert-stage.jpg', 'Music', 6),
  ('College Festivals', 'college-festivals', 'Multi-day cultural fests, headline concert nights, and campus stage engineering.', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80', 'Mic2', 7),
  ('Baby Shower', 'baby-shower', 'Sunlit conservatory brunches, artisanal dessert bars, and refined pastel styling.', 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80', 'Baby', 8),
  ('Private Parties', 'private-parties', 'Yacht deck cocktail hours, estate house parties, and bespoke supper clubs.', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80', 'Wine', 9)
ON CONFLICT (slug) DO NOTHING;

-- 2. PACKAGES (4 Tiers)
INSERT INTO public.packages (name, slug, tagline, price, guest_limit, features, included_services, is_popular, sort_order) VALUES
  (
    'Basic',
    'basic',
    'Refined essentials for intimate gatherings.',
    75000,
    80,
    '["Dedicated event coordinator", "Classic ivory floral styling", "Ambient warm lighting", "Standard audio & microphone setup", "Digital RSVP management", "4-hour event coverage"]'::jsonb,
    '["Venue styling", "Basic sound system", "Guest welcome desk", "Timeline blueprint"]'::jsonb,
    FALSE,
    1
  ),
  (
    'Standard',
    'standard',
    'Elevated design and seamless guest hospitality.',
    165000,
    180,
    '["Senior event planner + 2 coordinators", "Bespoke theme & floral backdrop", "Stage & mood uplighting", "Gourmet welcome drinks & canapé bar", "Professional photography (1 team)", "Custom printed stationery suite"]'::jsonb,
    '["Concept & moodboard", "Floral & stage design", "Photography", "DJ sound setup", "Hospitality team"]'::jsonb,
    FALSE,
    2
  ),
  (
    'Premium',
    'premium',
    'Signature luxury production tailored to perfection.',
    325000,
    350,
    '["Executive creative director & full team", "Architectural floral installations & crystal decor", "Multi-cuisine fine dining coordination", "Dual-camera photography + cinematic highlight film", "Live DJ, percussionist & intelligent lighting", "VIP valet & concierge lounge"]'::jsonb,
    '["Full-service planning", "Luxury florals & drapery", "Catering curation", "Photo & cinema film", "DJ & live act", "Guest concierge"]'::jsonb,
    TRUE,
    3
  ),
  (
    'Luxury',
    'luxury',
    'Unrivaled royal grandeur & white-glove curation.',
    650000,
    800,
    '["Celebrity-grade production house & 12-person crew", "Imported orchids, chandeliers & custom mandap/stage", "Michelin-style live culinary stations & mixology bar", "Editorial photography, drone & same-day film edit", "Headline artist booking & concert acoustics", "Private chauffeur & heritage hospitality suite"]'::jsonb,
    '["End-to-end bespoke production", "Custom architectural decor", "Chef''s tasting menu", "Editorial photo & drone film", "Headline entertainment", "Bridal/VIP styling", "Travel & logistics"]'::jsonb,
    FALSE,
    4
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. VENUES
INSERT INTO public.venues (name, city, address, capacity, price_per_day, description, amenities, image_url, rating) VALUES
  ('The Imperial Navy Ballroom', 'Mumbai', 'Apollo Bunder, Colaba, Mumbai', 650, 280000, 'Grand waterfront heritage ballroom featuring 28-foot ceilings, Venetian chandeliers, and sweeping views of the Arabian Sea.', '["Valet Parking", "Bridal Suite", "In-House Kitchen", "Acoustic Engineering", "Sea View Terrace"]'::jsonb, '/images/hero-gala.jpg', 4.9),
  ('Aurelia Palace Courtyard', 'Udaipur', 'Lake Pichola Promenade, Udaipur', 500, 340000, 'Sandstone royal courtyard framed by marble pavilions, reflection pools, and twilight lanterns designed for unforgettable ceremonies.', '["Lakefront Lawn", "Heritage Suites", "Fireworks Clearance", "Private Boat Jetty", "Poolside Lounge"]'::jsonb, '/images/wedding-royal.jpg', 5.0),
  ('Skyline Gold Terrace', 'Bengaluru', 'Lavelle Road, Central Bengaluru', 220, 125000, 'Architectural rooftop conservatory surrounded by glass balustrades, champagne bar decks, and panoramic twilight city views.', '["Retractable Roof", "Cocktail Bar", "Lounge Seating", "City Skyline View", "Elevator Access"]'::jsonb, 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80', 4.8),
  ('The Grand Meridian Hall', 'Delhi', 'Chanakyapuri Diplomatic Enclave, New Delhi', 850, 295000, 'State-of-the-art executive convention and gala ballroom outfitted with LED wall arrays, simultaneous translation booths, and VIP green rooms.', '["4K LED Stage", "VIP Green Rooms", "High-Speed Fiber", "Press Lounge", "Underground Parking"]'::jsonb, 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80', 4.9),
  ('Maison Rose Conservatory', 'Pune', 'Koregaon Park Annexe, Pune', 180, 95000, 'Sun-drenched botanical glasshouse with alabaster arches, manicured lawn courtyards, and fragrant rose pergolas ideal for daytime soirées.', '["Glasshouse Atrium", "Garden Lawn", "Bridal Dressing Room", "Natural Light", "Boutique Parking"]'::jsonb, '/images/engagement-garden.jpg', 4.8),
  ('Azure Cove Amphitheatre', 'Goa', 'Assagao Hills, North Goa', 1200, 240000, 'Open-air coastal stone amphitheatre built for acoustic gala concerts, destination sangeets, and cultural showcases under the stars.', '["Concert Rigging", "Artist Backstage", "Acoustic Shell", "Bar Pavilions", "Shuttle Access"]'::jsonb, '/images/concert-stage.jpg', 4.9),
  ('Glasswater Pavilion', 'Hyderabad', 'Jubilee Hills Lakefront, Hyderabad', 140, 110000, 'Ultra-private overwater glass pavilion featuring deep navy velvet furnishings and shimmering candlelit reflections for milestone evenings.', '["Waterfront Deck", "Private Chef Kitchen", "Climate Control", "Valet Service", "Audio Suite"]'::jsonb, 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80', 4.9),
  ('Sovereign Yacht Charter', 'Mumbai', 'Gateway Marina Jetty, Mumbai', 90, 185000, 'Three-deck luxury superyacht outfitted with cream bouclé lounges, champagne decks, and live DJ console cruising along the Mumbai coastline.', '["3-Deck Yacht", "Champagne Deck", "Crew & Captain", "Sound Console", "Private Boarding"]'::jsonb, 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80', 4.9);

-- 4. VENDORS (All 6 Roles)
INSERT INTO public.vendors (name, role, city, price, price_unit, rating, review_count, bio, image_url, specialties, phone, email) VALUES
  ('Atelier Veda Decor', 'decorator', 'Mumbai', 115000, 'per event', 4.9, 142, 'Architectural floral couture house known for sculptural white orchid arches, navy velvet drapery, and bespoke candlelit tablescapes.', 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80', '["Floral Architecture", "Mandap Design", "Lighting Scenography"]'::jsonb, '+91 98201 44012', 'hello@atelierveda.in'),
  ('Maison Lumière Design', 'decorator', 'Udaipur', 165000, 'per event', 5.0, 98, 'Heritage wedding scenographers crafting regal courtyard installations inspired by palace architecture and champagne gold textiles.', '/images/wedding-royal.jpg', '["Royal Mandaps", "Table Styling", "Chandelier Rigging"]'::jsonb, '+91 98290 33110', 'studio@maisonlumiere.in'),
  ('Saffron & Gold Culinary', 'caterer', 'Mumbai', 2400, 'per guest', 4.9, 214, 'Fine-dining banquet kitchen curating multi-course royal Indian tasting menus, artisanal patisserie towers, and live global stations.', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80', '["Live Grazing Tables", "Royal Indian Cuisine", "Artisanal Desserts"]'::jsonb, '+91 98111 77420', 'events@saffrongold.in'),
  ('Table No. Nine Gastronomy', 'caterer', 'Delhi', 1950, 'per guest', 4.8, 165, 'Contemporary event caterers specializing in plated executive galas, European canapé bars, and botanical zero-proof mixology.', 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80', '["Plated Dinners", "Cocktail Canapés", "Vegan Fine Dining"]'::jsonb, '+91 98102 66891', 'concierge@tablenonine.in'),
  ('Chronicle Films & Stills', 'photographer', 'Bengaluru', 95000, 'per event', 5.0, 187, 'Editorial wedding and gala photography collective capturing timeless candlelit frames, aerial cinema, and same-day highlight reels.', '/images/engagement-garden.jpg', '["Editorial Portraits", "Drone Cinema", "Same-Day Edits"]'::jsonb, '+91 99001 55219', 'bookings@chroniclefilms.in'),
  ('Velvet Frame Studio', 'photographer', 'Mumbai', 78000, 'per event', 4.8, 129, 'Fashion-inspired event visual storytellers focused on candid joy, architectural venue portraits, and heirloom linen photo books.', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80', '["Candid Coverage", "Corporate Media", "Heirloom Albums"]'::jsonb, '+91 98208 21409', 'team@velvetframe.in'),
  ('DJ Kian & Symphony Collective', 'dj', 'Goa', 68000, 'per event', 4.9, 156, 'Luxury club curator and live fusion producer pairing deep melodic house, Bollywood classics, and electric violinists.', '/images/concert-stage.jpg', '["Melodic House", "Live Violin Fusion", "Concert Lighting"]'::jsonb, '+91 98221 90431', 'mgmt@djkian.in'),
  ('Pulse Noir Entertainment', 'dj', 'Delhi', 55000, 'per event', 4.7, 112, 'High-energy sound engineers and emcees powering corporate after-parties, sangeet nights, and campus festival headliners.', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80', '["Festival Sound", "Sangeet Production", "Live Percussion"]'::jsonb, '+91 98114 45208', 'book@pulsenoir.in'),
  ('Meera Kapoor Artistry', 'makeup_artist', 'Mumbai', 42000, 'per event', 4.9, 173, 'Celebrity bridal and red-carpet beauty atelier specializing in luminous skin finishes, classic editorial hair, and drapery.', 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80', '["Bridal Couture", "HD Airbrush", "Editorial Styling"]'::jsonb, '+91 98204 88320', 'studio@meerakapoor.in'),
  ('Aurelia Event Atelier', 'event_planner', 'Mumbai', 145000, 'per event', 5.0, 204, 'Flagship luxury event planners managing end-to-end logistics, celebrity hospitality, vendor orchestration, and guest concierge.', '/images/hero-gala.jpg', '["Destination Weddings", "Executive Summits", "VIP Hospitality"]'::jsonb, '+91 98200 10045', 'atelier@eventease.in');

-- 5. EVENTS
INSERT INTO public.events (
  category_id, venue_id, title, slug, short_description, description, city, location, event_date, base_price, max_guests, image_url, highlights, rating, review_count, is_featured, status
) VALUES
  (
    (SELECT id FROM public.categories WHERE slug = 'wedding'),
    (SELECT id FROM public.venues WHERE name = 'Aurelia Palace Courtyard'),
    'Royal Pichola Palace Wedding',
    'royal-pichola-palace-wedding',
    'A three-day heritage wedding curation framed by reflection pools, ivory roses, and twilight lanterns.',
    'Step into a timeless royal celebration at Udaipur''s most storied lakeside courtyard. Our creative directors orchestrate every moment—from a sunset boat-arrival welcome to a candlelit floral mandap ceremony and grand gala reception accompanied by classical strings and Michelin-grade hospitality.',
    'Udaipur',
    'Lake Pichola Promenade, Udaipur',
    '2027-02-14',
    495000,
    500,
    '/images/wedding-royal.jpg',
    '["3-Day Heritage Itinerary", "Custom Floral Mandap", "Lakefront Reception", "Royal Culinary Tasting"]'::jsonb,
    5.0, 64, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'birthday'),
    (SELECT id FROM public.venues WHERE name = 'Skyline Gold Terrace'),
    'Golden Hour Rooftop Milestone Soirée',
    'golden-hour-rooftop-soiree',
    'Champagne towers, custom lounge styling, and skyline beats for unforgettable milestone birthdays.',
    'Celebrate life''s defining decades high above the city skyline. This signature soirée experience includes navy-and-gold bespoke lounge furniture, glowing champagne tower service, artisanal grazing displays, live acoustic DJ transitions, and editorial candid photography.',
    'Bengaluru',
    'Lavelle Road, Central Bengaluru',
    '2027-01-24',
    185000,
    220,
    'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    '["Champagne Tower Ritual", "Custom Skyline Decor", "Curated Cocktail Bar", "Live DJ & Saxophone"]'::jsonb,
    4.9, 48, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'corporate-events'),
    (SELECT id FROM public.venues WHERE name = 'The Grand Meridian Hall'),
    'Executive Global Leadership Summit & Gala',
    'executive-leadership-summit-gala',
    'High-precision corporate conference production followed by a black-tie awards banquet.',
    'Engineered for visionary organizations, Fortune 500 leaders, and flagship product reveals. We provide precision stage architecture, broadcast-grade AV & LED walls, VIP speaker lounges, press hospitality, and a seamlessly transitioned black-tie gala dinner.',
    'Delhi',
    'Chanakyapuri Diplomatic Enclave, New Delhi',
    '2027-03-08',
    360000,
    850,
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    '["4K Stage & LED Production", "Black-Tie Gala Dinner", "VIP Hospitality Suite", "Press & Media Desk"]'::jsonb,
    4.9, 52, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'engagement'),
    (SELECT id FROM public.venues WHERE name = 'Maison Rose Conservatory'),
    'Garden Conservatory Engagement Soirée',
    'garden-conservatory-engagement',
    'An airy romantic ring ceremony nestled beneath ivory rose arches and golden fairy lights.',
    'Surrounded by manicured botanical lawns and a sunlit glass conservatory, this enchanting engagement experience captures modern romance with understated luxury. Includes bespoke floral pergola design, vintage champagne bar, live acoustic trio, and heirloom photography.',
    'Pune',
    'Koregaon Park Annexe, Pune',
    '2027-01-31',
    210000,
    180,
    '/images/engagement-garden.jpg',
    '["Ivory Rose Pergola", "Champagne Coupe Bar", "Live Acoustic Trio", "Editorial Portrait Session"]'::jsonb,
    4.8, 39, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'concerts'),
    (SELECT id FROM public.venues WHERE name = 'Azure Cove Amphitheatre'),
    'Midnight Symphony & Acoustic Gala Night',
    'midnight-symphony-acoustic-gala',
    'Orchestral stage design and coastal acoustics under a deep navy starlit sky.',
    'An elevated live music production combining concert-grade engineering with VIP seated gala hospitality. Ideal for charity concerts, private artist showcases, and luxury brand festivals featuring dramatic golden lighting beams and curated gourmet intermission lounges.',
    'Goa',
    'Assagao Hills, North Goa',
    '2027-02-20',
    420000,
    1200,
    '/images/concert-stage.jpg',
    '["Concert-Grade Acoustics", "Golden Beam Lighting", "VIP Lounge Seating", "Artist Hospitality"]'::jsonb,
    4.9, 71, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'anniversary'),
    (SELECT id FROM public.venues WHERE name = 'Glasswater Pavilion'),
    'Silver & Gold Candlelit Anniversary Dinner',
    'silver-gold-candlelit-anniversary',
    'Private overwater dining with velvet seating, floating roses, and a dedicated chef.',
    'Honor cherished milestones with an intimate overwater pavilion reserved exclusively for your loved ones. Features hundreds of brass tapered candles, deep navy velvet seating, a bespoke 7-course tasting menu paired with sparkling vintages, and violin serenades.',
    'Hyderabad',
    'Jubilee Hills Lakefront, Hyderabad',
    '2027-02-06',
    160000,
    140,
    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    '["7-Course Tasting Menu", "Floating Floral Decor", "Overwater Glass Pavilion", "Live Violinist"]'::jsonb,
    5.0, 31, TRUE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'college-festivals'),
    (SELECT id FROM public.venues WHERE name = 'Azure Cove Amphitheatre'),
    'Aurora Campus Cultural Festival Production',
    'aurora-campus-cultural-festival',
    'Full-scale headline stage, lighting rig, and crowd management for flagship university fests.',
    'From main-stage truss engineering and artist coordination to sponsor pavilions and ticketing flow, EventEase transforms campus cultural festivals into unforgettable multi-day spectacles.',
    'Mumbai',
    'Bandra Reclamation Grounds, Mumbai',
    '2027-03-19',
    275000,
    1000,
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
    '["Main-Stage Rigging", "Artist Lineup Management", "Sponsor Booth Zones", "Security & Crowd Flow"]'::jsonb,
    4.8, 44, FALSE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'baby-shower'),
    (SELECT id FROM public.venues WHERE name = 'Maison Rose Conservatory'),
    'Ivory & Gold Botanical Baby Shower Brunch',
    'ivory-gold-botanical-baby-shower',
    'Warm sunlit conservatory brunch with tiered artisanal cake and refined porcelain tea service.',
    'Welcome new beginnings in serene, sunlit elegance. Thoughtfully composed beige and cream floral runners, organic linen draping, custom dessert atelier, keepsake guest gifting station, and soft harp accompaniment.',
    'Pune',
    'Koregaon Park Annexe, Pune',
    '2027-01-17',
    115000,
    120,
    'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80',
    '["Artisanal Tiered Cake", "Botanical Tea Service", "Keepsake Gift Table", "Soft Harp Music"]'::jsonb,
    4.9, 27, FALSE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'private-parties'),
    (SELECT id FROM public.venues WHERE name = 'Sovereign Yacht Charter'),
    'Twilight Yacht Deck Cocktail Soirée',
    'twilight-yacht-deck-soiree',
    'Exclusive three-deck yacht charter along the coastline with champagne lounges and sunset beats.',
    'Sail into twilight aboard our flagship private yacht tailored for intimate VIP celebrations, bachelor or bachelorette evenings, and luxury brand cocktail hours. Complete with crewed hospitality, private chef canapés, and curated sunset music.',
    'Mumbai',
    'Gateway Marina Jetty, Mumbai',
    '2027-02-28',
    245000,
    90,
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    '["Private 3-Deck Charter", "Champagne & Mixology", "Deck DJ Console", "Coastal Sunset Cruise"]'::jsonb,
    4.9, 36, FALSE, 'published'
  ),
  (
    (SELECT id FROM public.categories WHERE slug = 'wedding'),
    (SELECT id FROM public.venues WHERE name = 'The Imperial Navy Ballroom'),
    'Grand Imperial Ballroom Reception Gala',
    'grand-imperial-ballroom-reception',
    'Opulent black-tie wedding reception beneath towering crystal chandeliers and navy velvet drapes.',
    'A signature Mumbai palace reception uniting classical architectural grandeur with contemporary white-and-gold floral sculpture, grand banquet tables, live orchestra accompaniment, and white-glove culinary service.',
    'Mumbai',
    'Apollo Bunder, Colaba, Mumbai',
    '2027-03-14',
    440000,
    650,
    '/images/hero-gala.jpg',
    '["Crystal Chandelier Ballroom", "Sculptural Floral Arches", "Live Banquet Service", "Valet & Concierge"]'::jsonb,
    5.0, 58, FALSE, 'published'
  )
ON CONFLICT (slug) DO NOTHING;

-- 6. COUPONS
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, usage_limit, valid_until, is_active) VALUES
  ('EASE10', 'Enjoy 10% off your bespoke event booking (up to ₹50,000).', 'percent', 10, 100000, 50000, 200, '2027-12-31', TRUE),
  ('LUXURY25K', 'Flat ₹25,000 privilege credit on Premium & Luxury bookings.', 'fixed', 25000, 250000, NULL, 100, '2027-12-31', TRUE),
  ('WEDDING15', 'Exclusive 15% savings on seasonal royal wedding packages.', 'percent', 15, 300000, 100000, 50, '2027-09-30', TRUE)
ON CONFLICT (code) DO NOTHING;
