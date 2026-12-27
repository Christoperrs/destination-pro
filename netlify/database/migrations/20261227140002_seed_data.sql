-- Emerald Valley Village (destination-pro)
-- Idempotent Seed Data Migration (preserves all original live site content + rich demo records)

-- 1. Seed Users (passwords: Admin123! and Visitor123!)
INSERT INTO users (email, password_hash, full_name, phone, address, role, is_active)
VALUES
  (
    'admin@emeraldvalley.com',
    '$2a$10$4iZQ/r5.KG5wuQ/m.CO1zegpu6MrZmNuM3txInaqeStpvmsqx8qke',
    'Village Administrator',
    '+1 (555) 123-4500',
    '123 Mountain Road, Village Hall, Emerald Valley',
    'admin',
    TRUE
  ),
  (
    'visitor@emeraldvalley.com',
    '$2a$10$b/VJgFElWDKzg0pqkxVs6OkQsoexXTcy0s7OurceAH.ybWTcrlzzu',
    'Clara Evergreen',
    '+1 (555) 234-9901',
    '42 Pinewood Lane, Emerald Valley',
    'resident',
    TRUE
  )
ON CONFLICT (email) DO NOTHING;

-- 2. Seed Attractions (6 original + 2 recreational)
INSERT INTO attractions (
  slug, name, description, highlights, image, gallery, category,
  lat, lng, opening_hours, entry_fee, guide_fee, max_daily_visitors, featured, is_active, rating_avg, review_count
)
VALUES
  (
    'ancient-temple',
    'Ancient Temple',
    'A 12th century temple showcasing exquisite carvings and spiritual heritage of the region. The temple is surrounded by lush gardens and offers stunning views of the valley.',
    '["12th-century stone carvings", "Guided spiritual history tours", "Panoramic valley courtyard", "Peaceful lotus garden"]'::jsonb,
    'https://images.pexels.com/photos/827054/pexels-photo-827054.jpeg',
    '["https://images.pexels.com/photos/827054/pexels-photo-827054.jpeg", "https://images.pexels.com/photos/2450296/pexels-photo-2450296.jpeg"]'::jsonb,
    'cultural',
    34.0522, -118.2437,
    'Daily, 7:00 AM - 6:00 PM',
    8.00, 25.00, 120, TRUE, TRUE, 5.00, 1
  ),
  (
    'emerald-waterfall',
    'Emerald Waterfall',
    'A breathtaking 100-foot waterfall cascading over moss-covered rocks. The crystal-clear pool at the base is perfect for a refreshing swim during summer months.',
    '["100-foot natural cascade", "Safe natural swimming basin", "Shaded fern-lined trail", "Sunrise photography deck"]'::jsonb,
    'https://images.pexels.com/photos/358457/pexels-photo-358457.jpeg',
    '["https://images.pexels.com/photos/358457/pexels-photo-358457.jpeg", "https://images.pexels.com/photos/2662116/pexels-photo-2662116.jpeg"]'::jsonb,
    'natural',
    34.0580, -118.2422,
    'Daily, 6:30 AM - 6:30 PM',
    5.00, 20.00, 100, TRUE, TRUE, 5.00, 1
  ),
  (
    'heritage-museum',
    'Heritage Museum',
    'Explore the rich history and traditions of the village through artifacts, photographs, and interactive exhibits that bring the past to life.',
    '["Village founding archive (1843)", "Traditional loom & tool collection", "Interactive oral-history room", "Local artisan gift shop"]'::jsonb,
    'https://images.pexels.com/photos/1655312/pexels-photo-1655312.jpeg',
    '["https://images.pexels.com/photos/1655312/pexels-photo-1655312.jpeg"]'::jsonb,
    'historical',
    34.0511, -118.2428,
    'Tue - Sun, 9:00 AM - 5:00 PM',
    6.00, 15.00, 80, TRUE, TRUE, 4.50, 0
  ),
  (
    'valley-viewpoint',
    'Valley Viewpoint',
    'The most scenic spot in the village offering panoramic views of the valley, mountains, and surrounding villages. Perfect for sunset photography.',
    '["360-degree mountain vista", "Wooden sunset viewing deck", "Stargazing friendly zone", "Picnic benches & binoculars"]'::jsonb,
    'https://images.pexels.com/photos/1624438/pexels-photo-1624438.jpeg',
    '["https://images.pexels.com/photos/1624438/pexels-photo-1624438.jpeg"]'::jsonb,
    'natural',
    34.0530, -118.2450,
    'Open 24 Hours',
    0.00, 18.00, 150, FALSE, TRUE, 4.90, 0
  ),
  (
    'artisan-market',
    'Artisan Market',
    'A vibrant marketplace where local craftspeople sell handmade goods, from textiles and pottery to woodwork and jewelry.',
    '["40+ local artisan stalls", "Live pottery & weaving demos", "Organic honey & herbal teas", "Weekend acoustic music"]'::jsonb,
    'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg',
    '["https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg"]'::jsonb,
    'cultural',
    34.0519, -118.2410,
    'Wed - Sun, 9:00 AM - 6:00 PM',
    0.00, 15.00, 250, FALSE, TRUE, 4.80, 0
  ),
  (
    'colonial-bridge',
    'Colonial Bridge',
    'A historic stone bridge built during the colonial era that spans the village river. The architecture showcases remarkable engineering of its time.',
    '["Hand-cut granite archways", "Historic riverfront promenade", "Evening lantern illumination", "Interpretive heritage plaques"]'::jsonb,
    'https://images.pexels.com/photos/161864/venice-gondola-boat-italy-161864.jpeg',
    '["https://images.pexels.com/photos/161864/venice-gondola-boat-italy-161864.jpeg"]'::jsonb,
    'historical',
    34.0505, -118.2427,
    'Open 24 Hours',
    0.00, 12.00, 200, FALSE, TRUE, 4.70, 0
  ),
  (
    'river-kayaking-trail',
    'River Kayaking Trail',
    'Glide down gentle emerald rapids flanked by ancient cedars and wildflowers. Beginner-friendly single and tandem kayaks are available with safety gear included.',
    '["5 km calm scenic waterway", "Life vests & paddles included", "Certified river guide option", "Riverside birdwatching stops"]'::jsonb,
    'https://images.pexels.com/photos/2662116/pexels-photo-2662116.jpeg',
    '["https://images.pexels.com/photos/2662116/pexels-photo-2662116.jpeg"]'::jsonb,
    'recreational',
    34.0548, -118.2462,
    'Daily, 8:00 AM - 4:30 PM',
    18.00, 30.00, 40, FALSE, TRUE, 4.90, 0
  ),
  (
    'pine-ridge-hiking-loop',
    'Pine Ridge Hiking Loop',
    'A well-marked 8-kilometer loop winding through fragrant pine forests, wooden footbridges, and alpine meadows overlooking Emerald Valley.',
    '["Moderate 2.5-hour circuit", "Wildflower meadow rest stop", "Wildlife tracking points", "Trailhead map kiosk"]'::jsonb,
    'https://images.pexels.com/photos/1578750/pexels-photo-1578750.jpeg',
    '["https://images.pexels.com/photos/1578750/pexels-photo-1578750.jpeg"]'::jsonb,
    'recreational',
    34.0562, -118.2405,
    'Daily, 6:00 AM - 5:30 PM',
    4.00, 25.00, 60, FALSE, TRUE, 4.80, 0
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed Events (6 original + 1 recreational, dates in 2027)
INSERT INTO events (
  slug, title, description, event_date, time_range, location, lat, lng, image,
  category, capacity, registered_count, ticket_price, organizer, is_featured, is_active
)
VALUES
  (
    'annual-harvest-festival',
    'Annual Harvest Festival',
    'Celebrate the bountiful harvest season with traditional dances, local cuisine, and agricultural exhibitions. Join us for a day of community celebration and thanksgiving.',
    '2027-10-15', '10:00 AM - 6:00 PM', 'Village Square', 34.0520, -118.2430,
    'https://images.pexels.com/photos/2526105/pexels-photo-2526105.jpeg',
    'cultural', 300, 2, 0.00, 'Emerald Valley Cultural Committee', TRUE, TRUE
  ),
  (
    'summer-solstice-celebration',
    'Summer Solstice Celebration',
    'An ancient tradition celebrating the longest day of the year with music, bonfires, and rituals that have been passed down through generations.',
    '2027-06-21', '7:00 PM - 12:00 AM', 'Temple Grounds', 34.0522, -118.2437,
    'https://images.pexels.com/photos/167300/pexels-photo-167300.jpeg',
    'cultural', 220, 0, 10.00, 'Ancient Temple Heritage Guild', FALSE, TRUE
  ),
  (
    'community-cleanup-day',
    'Community Cleanup Day',
    'Join fellow villagers in cleaning up our beautiful home. Equipment will be provided, and the day will end with a community barbecue.',
    '2027-04-22', '9:00 AM - 2:00 PM', 'Meeting at Village Hall', 34.0513, -118.2431,
    'https://images.pexels.com/photos/6646917/pexels-photo-6646917.jpeg',
    'community', 120, 0, 0.00, 'Village Eco Volunteers', FALSE, TRUE
  ),
  (
    'monthly-village-council-meeting',
    'Monthly Village Council Meeting',
    'Open forum for all residents to discuss village matters, infrastructure projects, and community initiatives.',
    '2027-05-05', '6:30 PM - 8:30 PM', 'Village Hall', 34.0513, -118.2431,
    'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg',
    'community', 80, 0, 0.00, 'Emerald Valley Council', FALSE, TRUE
  ),
  (
    'traditional-dance-workshop',
    'Traditional Dance Workshop',
    'Learn the traditional dances of our village from master performers. All ages and skill levels welcome.',
    '2027-05-12', '4:00 PM - 6:00 PM', 'Community Center', 34.0517, -118.2424,
    'https://images.pexels.com/photos/3998365/pexels-photo-3998365.jpeg',
    'cultural', 40, 0, 5.00, 'Valley Performing Arts', FALSE, TRUE
  ),
  (
    'village-founders-day',
    'Village Founder''s Day',
    'Annual celebration honoring our village''s founding with historical reenactments, speeches, and a community feast.',
    '2027-09-03', '11:00 AM - 10:00 PM', 'Throughout the Village', 34.0522, -118.2437,
    'https://images.pexels.com/photos/2774556/pexels-photo-2774556.jpeg',
    'religious', 350, 0, 0.00, 'Emerald Valley Historical Society', FALSE, TRUE
  ),
  (
    'emerald-valley-trail-run',
    'Emerald Valley Trail Run',
    'A scenic 10K community trail run winding past Pine Ridge, Colonial Bridge, and Emerald Waterfall with finisher medals and local farm refreshments.',
    '2027-07-18', '7:00 AM - 11:00 AM', 'Valley Viewpoint Trailhead', 34.0530, -118.2450,
    'https://images.pexels.com/photos/2524368/pexels-photo-2524368.jpeg',
    'recreational', 150, 0, 15.00, 'Forest Trails Guide Service', FALSE, TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Seed Village Directory (6 original listings)
INSERT INTO directory_listings (
  slug, name, category, description, phone, email, address, website, opening_hours,
  image, products, lat, lng, approval_status, is_featured
)
VALUES
  (
    'green-valley-organic-farms',
    'Green Valley Organic Farms',
    'farm',
    'Family-owned organic farm specializing in heirloom vegetables and free-range eggs. Farm tours available on weekends.',
    '+1 (555) 123-4567', 'info@greenvalleyfarm.com', '123 Farm Road, Emerald Valley', 'https://greenvalleyfarm.example',
    'Daily, 7:00 AM - 5:00 PM',
    'https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg',
    '["Organic vegetables", "Free-range eggs", "Honey", "Jams"]'::jsonb,
    34.0522, -118.2437, 'approved', TRUE
  ),
  (
    'valley-view-inn',
    'Valley View Inn',
    'business',
    'Charming bed and breakfast with panoramic valley views. Traditional architecture with modern amenities.',
    '+1 (555) 234-5678', 'reservations@valleyviewinn.com', '45 Hillside Road, Emerald Valley', 'https://valleyviewinn.example',
    'Check-in 2:00 PM / 24h Front Desk',
    'https://images.pexels.com/photos/261102/pexels-photo-261102.jpeg',
    '["Mountain-view suites", "Farmhouse breakfast", "Airport shuttle"]'::jsonb,
    34.0530, -118.2447, 'approved', TRUE
  ),
  (
    'kumar-family',
    'Kumar Family',
    'resident',
    'Multi-generational family living in the village for over 150 years. Known for traditional storytelling and cultural preservation.',
    NULL, NULL, '78 Heritage Lane, Emerald Valley', NULL,
    'By Appointment',
    'https://images.pexels.com/photos/7551434/pexels-photo-7551434.jpeg',
    '["Heritage storytelling", "Historical archives"]'::jsonb,
    34.0509, -118.2421, 'approved', FALSE
  ),
  (
    'mountain-pottery-studio',
    'Mountain Pottery Studio',
    'artisan',
    'Handcrafted ceramics using traditional techniques and locally sourced clay. Studio visits and pottery classes available.',
    '+1 (555) 345-6789', 'create@mountainpottery.com', '12 Artisan Alley, Emerald Valley', 'https://mountainpottery.example',
    'Wed - Sun, 10:00 AM - 6:00 PM',
    'https://images.pexels.com/photos/3094339/pexels-photo-3094339.jpeg',
    '["Decorative pottery", "Functional kitchenware", "Custom orders"]'::jsonb,
    34.0515, -118.2420, 'approved', TRUE
  ),
  (
    'emerald-valley-cafe',
    'Emerald Valley Cafe',
    'business',
    'Cozy cafe serving locally sourced food and specialty coffee. Famous for homemade pastries and mountain views.',
    '+1 (555) 456-7890', 'hello@emeraldvalleycafe.com', '56 Main Street, Emerald Valley', 'https://emeraldvalleycafe.example',
    'Daily, 7:00 AM - 8:00 PM',
    'https://images.pexels.com/photos/1850619/pexels-photo-1850619.jpeg',
    '["Specialty coffee", "Homemade pastries", "Organic brunch"]'::jsonb,
    34.0518, -118.2435, 'approved', FALSE
  ),
  (
    'forest-trails-guide-service',
    'Forest Trails Guide Service',
    'business',
    'Expert-led hiking, bird watching, and nature photography tours through the surrounding forests and mountains.',
    '+1 (555) 567-8901', 'bookings@foresttrailsguide.com', '89 Woodland Way, Emerald Valley', 'https://foresttrailsguide.example',
    'Daily, 6:00 AM - 6:00 PM',
    'https://images.pexels.com/photos/2524368/pexels-photo-2524368.jpeg',
    '["Guided hikes", "Bird watching tours", "Photography treks"]'::jsonb,
    34.0525, -118.2450, 'approved', FALSE
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Seed News Articles (5 original, Heavy Rainfall Warning active as alert banner)
INSERT INTO news_articles (
  slug, title, summary, content, published_date, category, image, author_name, is_active_alert, is_published
)
VALUES
  (
    'new-tourism-initiative-launched',
    'New Tourism Initiative Launched',
    'The village council has approved a new sustainable tourism initiative covering visitor facilities, local guide training, and eco-friendly attractions.',
    'The village council has approved a new tourism initiative aimed at promoting sustainable tourism in our community. The program includes improvements to visitor facilities, training for local guides, and development of eco-friendly attractions. Beginning next quarter, local artisans and farmers will also receive priority booths at the weekend Artisan Market, alongside upgraded directional signage and online tour reservations.',
    '2026-12-18', 'announcement',
    'https://images.pexels.com/photos/6169668/pexels-photo-6169668.jpeg',
    'Village Council', FALSE, TRUE
  ),
  (
    'road-repairs-scheduled',
    'Road Repairs Scheduled',
    'The main road leading to the village will undergo repairs starting next week. Expect minor delays and follow alternative routes.',
    'The main road leading to the village will undergo repairs starting next week. Expect minor delays and follow alternative routes where indicated. The work is expected to last for 10 days. Signage will guide visitors arriving for Emerald Waterfall and Valley Viewpoint via the East Ridge bypass. Public shuttle services remain on schedule.',
    '2026-12-15', 'update', NULL, 'Public Works Office', FALSE, TRUE
  ),
  (
    'village-wins-cleanest-village-award',
    'Village Wins "Cleanest Village" Award',
    'Emerald Valley has been recognized as the cleanest village in the region for the third consecutive year.',
    'Our village has been recognized as the cleanest in the region for the third consecutive year. This award recognizes the community''s commitment to environmental stewardship and sustainable practices, including our zero-plastic market pledge, solar-powered street lighting, and monthly community cleanup drives.',
    '2026-12-10', 'general',
    'https://images.pexels.com/photos/3747463/pexels-photo-3747463.jpeg',
    'Emerald Valley Editorial', FALSE, TRUE
  ),
  (
    'heavy-rainfall-warning',
    'Heavy Rainfall Warning',
    'Meteorological advisory: Heavy rainfall expected over the next 48 hours. Visitors near the river trail and waterfall should exercise caution.',
    'The meteorological department has issued a heavy rainfall warning for our area over the next 48 hours. Residents are advised to secure their properties and avoid unnecessary travel. Slippery trail conditions are expected along Emerald Waterfall and Pine Ridge Hiking Loop. Please contact the village emergency desk if you notice blocked drains or fallen branches.',
    '2026-12-26', 'emergency', NULL, 'Emergency Management Desk', TRUE, TRUE
  ),
  (
    'new-health-center-opening-next-month',
    'New Health Center Opening Next Month',
    'A modern primary healthcare and emergency center opens in Emerald Valley next month with visiting specialist consultations.',
    'A state-of-the-art health center will open in our village next month. The facility will provide primary healthcare services, emergency care, and specialized consultations by visiting doctors. Both residents and travelers visiting Emerald Valley will have convenient access to walk-in urgent care and pharmacy services.',
    '2026-12-01', 'announcement',
    'https://images.pexels.com/photos/6129507/pexels-photo-6129507.jpeg',
    'Village Health Board', FALSE, TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 6. Seed Reviews & Original Testimonials (idempotent check via NOT EXISTS)
INSERT INTO reviews (attraction_id, author_name, author_location, author_avatar, rating, comment, is_featured_testimonial, is_approved)
SELECT NULL, 'Sarah Johnson', 'New York, USA',
       'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=600',
       5, 'Visiting Emerald Valley was like stepping into another world. The natural beauty, coupled with the warm hospitality of the villagers, made it an unforgettable experience.', TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE author_name = 'Sarah Johnson' AND is_featured_testimonial = TRUE);

INSERT INTO reviews (attraction_id, author_name, author_location, author_avatar, rating, comment, is_featured_testimonial, is_approved)
SELECT NULL, 'Michael Chen', 'Toronto, Canada',
       'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=600',
       5, 'The cultural immersion programs offered by the village were exceptional. I learned traditional crafts and cooking methods that have been passed down for generations.', TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE author_name = 'Michael Chen' AND is_featured_testimonial = TRUE);

INSERT INTO reviews (attraction_id, author_name, author_location, author_avatar, rating, comment, is_featured_testimonial, is_approved)
SELECT NULL, 'Emma Martinez', 'Barcelona, Spain',
       'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=600',
       5, 'As a photographer, I was mesmerized by the stunning landscapes and cultural heritage sites. Every corner of Emerald Valley tells a beautiful story.', TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE author_name = 'Emma Martinez' AND is_featured_testimonial = TRUE);

INSERT INTO reviews (attraction_id, author_name, author_location, rating, comment, is_featured_testimonial, is_approved)
SELECT a.id, 'Daniel Brooks', 'Seattle, USA', 5,
       'The morning light hitting the carved courtyard of the Ancient Temple is breathtaking. Hiring a local guide was well worth it.', FALSE, TRUE
FROM attractions a WHERE a.slug = 'ancient-temple'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE author_name = 'Daniel Brooks' AND attraction_id = a.id);

INSERT INTO reviews (attraction_id, author_name, author_location, rating, comment, is_featured_testimonial, is_approved)
SELECT a.id, 'Nadia Pratama', 'Bandung, Indonesia', 5,
       'Crystal clear pool and well-maintained trail down to Emerald Waterfall. Arrive early for quiet photos!', FALSE, TRUE
FROM attractions a WHERE a.slug = 'emerald-waterfall'
  AND NOT EXISTS (SELECT 1 FROM reviews WHERE author_name = 'Nadia Pratama' AND attraction_id = a.id);

-- 7. Seed Gallery Photos
INSERT INTO gallery_photos (title, caption, image_url, category, photographer_name, likes_count, is_approved)
SELECT * FROM (VALUES
  ('Mist Over Emerald Valley', 'Golden sunrise rolling across the valley ridges.', 'https://images.pexels.com/photos/1578750/pexels-photo-1578750.jpeg', 'landscape', 'Emma Martinez', 42, TRUE),
  ('Waterfall Cascade', 'Emerald Waterfall at peak morning flow.', 'https://images.pexels.com/photos/358457/pexels-photo-358457.jpeg', 'landscape', 'Daniel Brooks', 38, TRUE),
  ('Temple Courtyard', 'Carved arches from the 12th century sanctuary.', 'https://images.pexels.com/photos/827054/pexels-photo-827054.jpeg', 'heritage', 'Clara Evergreen', 29, TRUE),
  ('Market Morning Colors', 'Fresh crafts and spices at the weekend Artisan Market.', 'https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg', 'culture', 'Sarah Johnson', 34, TRUE),
  ('Harvest Lantern Evening', 'Annual Harvest Festival lights in Village Square.', 'https://images.pexels.com/photos/2526105/pexels-photo-2526105.jpeg', 'community', 'Michael Chen', 51, TRUE),
  ('Hand-Thrown Ceramics', 'Mountain Pottery Studio wheel session.', 'https://images.pexels.com/photos/3094339/pexels-photo-3094339.jpeg', 'culture', 'Nadia Pratama', 27, TRUE),
  ('Sunset Ridge Panorama', 'Evening glow from the Valley Viewpoint deck.', 'https://images.pexels.com/photos/1624438/pexels-photo-1624438.jpeg', 'wildlife', 'Forest Trails Guide', 44, TRUE),
  ('Historic Stone Arch', 'Colonial Bridge spanning the quiet river.', 'https://images.pexels.com/photos/161864/venice-gondola-boat-italy-161864.jpeg', 'heritage', 'Village Archive', 31, TRUE)
) AS v(title, caption, image_url, category, photographer_name, likes_count, is_approved)
WHERE NOT EXISTS (SELECT 1 FROM gallery_photos WHERE gallery_photos.title = v.title);

-- 8. Seed Village Settings
INSERT INTO village_settings (key, value)
VALUES
  ('village_name', 'Emerald Valley Village'),
  ('tagline', 'Village Tourism'),
  ('location_short', 'Mountain Region, Evergreen State'),
  ('address', '123 Mountain Road, Emerald Valley, Evergreen State, 12345'),
  ('phone', '+1 (555) 123-4567'),
  ('email', 'info@emeraldvalley.com'),
  ('support_email', 'support@emeraldvalley.com'),
  ('office_hours', 'Mon-Fri: 9AM-5PM | Sat: 10AM-2PM'),
  ('hall_rate_morning', '75.00'),
  ('hall_rate_afternoon', '90.00'),
  ('hall_rate_full_day', '150.00'),
  ('utility_admin_fee', '1.50'),
  ('established_year', '1843')
ON CONFLICT (key) DO NOTHING;

-- 9. Seed Sample Activity for visitor@emeraldvalley.com
INSERT INTO tour_bookings (
  booking_ref, attraction_id, user_id, visitor_name, visitor_email, visitor_phone,
  visit_date, time_slot, visitors_count, include_guide, special_notes,
  total_amount, status, payment_status, payment_method, paid_at
)
SELECT
  'EV-TOUR-2026-DEMO01', a.id, u.id, u.full_name, u.email, u.phone,
  '2027-02-14', 'morning', 2, TRUE, 'Interested in architectural history of the temple.',
  41.00, 'confirmed', 'paid', 'qris', NOW()
FROM attractions a, users u
WHERE a.slug = 'ancient-temple' AND u.email = 'visitor@emeraldvalley.com'
ON CONFLICT (booking_ref) DO NOTHING;

INSERT INTO event_rsvps (
  rsvp_ref, event_id, user_id, attendee_name, attendee_email, attendee_phone, tickets_count, total_amount, notes, status
)
SELECT
  'EV-EVT-2026-DEMO01', e.id, u.id, u.full_name, u.email, u.phone, 2, 0.00, 'Excited for the harvest dance performance!', 'confirmed'
FROM events e, users u
WHERE e.slug = 'annual-harvest-festival' AND u.email = 'visitor@emeraldvalley.com'
ON CONFLICT (rsvp_ref) DO NOTHING;

INSERT INTO service_requests (
  ticket_ref, service_type, user_id, applicant_name, applicant_email, applicant_phone,
  subject, details, booking_date, booking_slot, fee_amount, payment_status, priority, status, admin_notes
)
SELECT
  'EV-SRV-2026-DEMO01', 'hall_booking', u.id, u.full_name, u.email, u.phone,
  'Community Pottery Workshop',
  '{"eventType":"Workshop","expectedGuests":35,"equipment":"Tables, chairs, projector"}'::jsonb,
  '2027-03-10', 'afternoon', 90.00, 'paid', 'normal', 'approved',
  'Confirmed. Please collect the hall keys from Village Hall reception 30 minutes prior.'
FROM users u WHERE u.email = 'visitor@emeraldvalley.com'
ON CONFLICT (ticket_ref) DO NOTHING;

INSERT INTO utility_payments (
  receipt_ref, user_id, account_number, payer_name, payer_email, payer_phone,
  utility_type, billing_period, amount, admin_fee, total_paid, payment_method, status, paid_at
)
SELECT
  'EV-PAY-2026-DEMO01', u.id, 'EV-WTR-1042', u.full_name, u.email, u.phone,
  'water', '2026-12', 24.00, 1.50, 25.50, 'bank_transfer', 'paid', NOW()
FROM users u WHERE u.email = 'visitor@emeraldvalley.com'
ON CONFLICT (receipt_ref) DO NOTHING;

INSERT INTO newsletter_subscribers (email, name, status)
VALUES ('visitor@emeraldvalley.com', 'Clara Evergreen', 'active')
ON CONFLICT (email) DO NOTHING;
