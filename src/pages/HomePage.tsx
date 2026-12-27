import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Globe,
  Landmark,
  Mail,
  MapPin,
  Newspaper,
  Phone,
  Shield,
  Star,
  Store,
  Users,
} from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../lib/api";
import { useSettings } from "../context/SettingsContext";
import { Button } from "../components/Button";
import { Card, CardBody, CardHeader, Section, SectionTitle } from "../components/UI";
import { ModalDialog } from "../components/ModalDialog";
import type { Attraction, DirectoryListing, Review, VillageEvent } from "../types";

const FEATURES = [
  {
    icon: MapPin,
    title: "Discover Attractions",
    description: "Explore ancient temples, waterfalls, viewpoints, and book guided local tours online.",
    to: "/tourism",
  },
  {
    icon: Calendar,
    title: "Upcoming Events",
    description: "Stay updated with festivals and cultural celebrations, and reserve your seats instantly.",
    to: "/events",
  },
  {
    icon: Users,
    title: "Village Directory",
    description: "Connect directly with local businesses, farms, artisans, and heritage residents.",
    to: "/directory",
  },
  {
    icon: Newspaper,
    title: "Local News & Alerts",
    description: "Keep informed about council announcements, developments, and real-time weather alerts.",
    to: "/news",
  },
  {
    icon: Landmark,
    title: "Photo Gallery",
    description: "Browse curated community photography and share your own Emerald Valley memories.",
    to: "/gallery",
  },
  {
    icon: Shield,
    title: "Online Services",
    description: "Pay utilities, reserve the community hall, apply for IDs, or report issues with live tracking.",
    to: "/services",
  },
];

export const HomePage: React.FC = () => {
  const { settings } = useSettings();
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [events, setEvents] = useState<VillageEvent[]>([]);
  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyForm, setStoryForm] = useState({ authorName: "", authorLocation: "", rating: 5, comment: "", website: "" });
  const [storyMsg, setStoryMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [storySaving, setStorySaving] = useState(false);

  useEffect(() => {
    apiRequest<{ attractions: Attraction[] }>("/api/attractions?featured=true")
      .then((r) => setAttractions(r.attractions.slice(0, 3)))
      .catch(() => {});
    apiRequest<{ events: VillageEvent[] }>("/api/events")
      .then((r) => setEvents(r.events.slice(0, 3)))
      .catch(() => {});
    apiRequest<{ listings: DirectoryListing[] }>("/api/directory")
      .then((r) => {
        const picked = [
          r.listings.find((l) => l.category === "business"),
          r.listings.find((l) => l.category === "farm"),
          r.listings.find((l) => l.category === "artisan"),
        ].filter(Boolean) as DirectoryListing[];
        setListings(picked.length > 0 ? picked : r.listings.slice(0, 3));
      })
      .catch(() => {});
    apiRequest<{ reviews: Review[] }>("/api/reviews?featured=true")
      .then((r) => setTestimonials(r.reviews.slice(0, 3)))
      .catch(() => {});
  }, []);

  const scrollToAbout = () => {
    document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStorySaving(true);
    setStoryMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/reviews", {
        method: "POST",
        body: JSON.stringify(storyForm),
      });
      setStoryMsg({ type: "ok", text: res.message });
      setStoryForm({ authorName: "", authorLocation: "", rating: 5, comment: "", website: "" });
    } catch (err) {
      setStoryMsg({ type: "err", text: err instanceof Error ? err.message : "Could not submit story." });
    } finally {
      setStorySaving(false);
    }
  };

  return (
    <main>
      {/* 1. Hero Section */}
      <section className="relative h-screen min-h-[600px] bg-hero-pattern bg-cover bg-center flex items-center">
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50" />
        <div className="container-custom relative z-10 text-white pt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-3xl"
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-5 leading-tight">
              Discover the Magic of <span className="text-primary-300">Emerald Valley</span>
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl mb-8 text-gray-200 max-w-2xl">
              Experience authentic village life, breathtaking scenery, and centuries of cultural heritage.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/tourism">
                <Button variant="primary" size="lg">
                  Explore Attractions
                </Button>
              </Link>
              <Link to="/services/tourist-info">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white text-white hover:bg-white hover:text-primary-700"
                >
                  Plan Your Visit
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        <motion.button
          type="button"
          onClick={scrollToAbout}
          aria-label="Scroll down to about section"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white flex flex-col items-center cursor-pointer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          <span className="text-xs tracking-wider uppercase mb-1">Scroll Down</span>
          <ChevronDown size={22} />
        </motion.button>
      </section>

      {/* 2. About / Intro Section */}
      <Section id="about" bgColor="bg-white">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/2450296/pexels-photo-2450296.jpeg"
                alt="Scenic view of Emerald Valley Village"
                className="rounded-lg shadow-xl w-full object-cover h-[440px]"
              />
              <div className="absolute -bottom-5 -right-3 sm:-right-6 bg-white p-4 rounded-lg shadow-lg border border-gray-100">
                <p className="text-primary-600 font-serif font-semibold text-lg">
                  Established {settings.established_year || "1843"}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-gray-900">
              A Hidden Gem in the Heart of Nature
            </h2>
            <p className="text-gray-600 mb-5 leading-relaxed">
              Nestled between majestic mountains and pristine rivers, Emerald Valley Village is a
              testament to the harmony between nature and human habitation. For generations, our
              village has preserved ancient traditions while embracing sustainable growth.
            </p>
            <p className="text-gray-600 mb-8 leading-relaxed">
              From our historic stone temples to vibrant local markets, every corner of Emerald
              Valley tells a story of cultural richness and natural beauty. Our community takes
              pride in our heritage and welcomes visitors from around the world.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <div className="bg-primary-100 p-3 rounded-full text-primary-600 shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 font-sans">Sustainable Tourism</h4>
                  <p className="text-gray-600 text-sm">Eco-friendly practices preserving our valley.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-primary-100 p-3 rounded-full text-primary-600 shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 font-sans">Local Craftsmanship</h4>
                  <p className="text-gray-600 text-sm">Centuries-old traditions kept alive by artisans.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-primary-100 p-3 rounded-full text-primary-600 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 font-sans">Scenic Beauty</h4>
                  <p className="text-gray-600 text-sm">Breathtaking landscapes at every turn.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="bg-primary-100 p-3 rounded-full text-primary-600 shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-0.5 font-sans">Cultural Festivals</h4>
                  <p className="text-gray-600 text-sm">Vibrant celebrations throughout the year.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Section>

      {/* 3. Experience Village Life (6 Features) */}
      <Section bgColor="bg-gray-50">
        <SectionTitle
          title="Experience Village Life"
          subtitle="Explore everything our village has to offer through our comprehensive tourism and community platform."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
              >
                <Link
                  to={f.to}
                  className="block h-full bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-all border border-transparent hover:border-primary-200 group"
                >
                  <div className="bg-primary-50 w-14 h-14 rounded-full flex items-center justify-center mb-4 text-primary-600 group-hover:bg-primary-500 group-hover:text-white transition-colors">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">{f.title}</h3>
                  <p className="text-gray-600 text-sm mb-3">{f.description}</p>
                  <span className="inline-flex items-center text-sm font-medium text-primary-600 group-hover:text-primary-700">
                    Open <ArrowRight className="w-4 h-4 ml-1" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {/* 4. Top Attractions (Live from PostgreSQL) */}
      <Section bgColor="bg-white">
        <SectionTitle
          title="Top Attractions"
          subtitle="Discover the most breathtaking places that make our village a must-visit destination."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {attractions.map((item) => (
            <div key={item.id} className="group flex flex-col">
              <div className="overflow-hidden rounded-lg shadow-md mb-4 relative">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-64 object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 bg-white/90 text-primary-800 px-2.5 py-1 rounded-full text-xs font-medium capitalize">
                  {item.category}
                </span>
                <span className="absolute top-3 right-3 bg-gray-900/75 text-white px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {item.ratingAvg.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="text-xl font-semibold text-gray-900">{item.name}</h3>
                <span className="text-sm font-semibold text-primary-700 whitespace-nowrap">
                  {item.entryFee === 0 ? "Free" : formatCurrency(item.entryFee)}
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">{item.description}</p>
              <Link
                to={`/tourism/${item.id}`}
                className="inline-flex items-center text-primary-600 hover:text-primary-700 font-medium text-sm"
              >
                Explore &amp; Book <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/tourism">
            <Button variant="outline">View All Attractions</Button>
          </Link>
        </div>
      </Section>

      {/* 5. Upcoming Events (Live from PostgreSQL) */}
      <Section bgColor="bg-gray-50">
        <SectionTitle
          title="Upcoming Events"
          subtitle="Join us for cultural celebrations, community gatherings, and traditional festivals."
        />
        <div className="space-y-6">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-lg shadow-md overflow-hidden md:flex hover:shadow-lg transition-shadow"
            >
              <div className="md:w-1/3 shrink-0">
                <img
                  src={ev.image}
                  alt={ev.title}
                  className="w-full h-56 md:h-full object-cover"
                />
              </div>
              <div className="p-6 md:w-2/3 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="bg-primary-100 text-primary-800 px-3 py-0.5 rounded-full text-xs font-medium capitalize">
                      {ev.category}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="flex items-center text-gray-600 text-sm">
                      <Calendar className="w-4 h-4 mr-1 text-primary-600" />
                      {formatDate(ev.eventDate)}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{ev.title}</h3>
                  <p className="text-gray-600 text-sm mb-4">{ev.description}</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500 mb-4">
                    <span className="flex items-center">
                      <Clock className="w-4 h-4 mr-1 text-primary-500" />
                      {ev.timeRange}
                    </span>
                    <span className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1 text-primary-500" />
                      {ev.location}
                    </span>
                    <span className="text-primary-700 font-medium">
                      {Math.max(0, ev.capacity - ev.registeredCount)} seats left
                    </span>
                  </div>
                </div>
                <div>
                  <Link
                    to={`/events/${ev.id}`}
                    className="inline-flex items-center text-primary-600 hover:text-primary-700 font-medium text-sm"
                  >
                    Event Details &amp; RSVP <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/events">
            <Button variant="outline">View All Events</Button>
          </Link>
        </div>
      </Section>

      {/* 6. Village Directory Highlight */}
      <Section bgColor="bg-white">
        <SectionTitle
          title="Village Directory"
          subtitle="Connect with local businesses, farmers, artisans, and residents to experience authentic village life."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {listings.map((item) => (
            <Card key={item.id} className="flex flex-col">
              <div className="h-48 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <CardHeader>
                <span className="inline-block bg-gray-100 text-gray-800 px-3 py-0.5 rounded-full text-xs font-medium capitalize mb-2">
                  {item.category}
                </span>
                <h3 className="text-xl font-semibold text-gray-900">{item.name}</h3>
              </CardHeader>
              <CardBody className="flex-grow flex flex-col">
                <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-grow">
                  {item.description}
                </p>
                <div className="space-y-1.5 mb-4 text-xs text-gray-600">
                  {item.phone && (
                    <div className="flex items-center">
                      <Phone className="w-3.5 h-3.5 mr-2 text-primary-500" />
                      <span>{item.phone}</span>
                    </div>
                  )}
                  {item.email && (
                    <div className="flex items-center">
                      <Mail className="w-3.5 h-3.5 mr-2 text-primary-500" />
                      <span>{item.email}</span>
                    </div>
                  )}
                  {item.address && (
                    <div className="flex items-start">
                      <MapPin className="w-3.5 h-3.5 mr-2 mt-0.5 text-primary-500 shrink-0" />
                      <span>{item.address}</span>
                    </div>
                  )}
                </div>
                <Link
                  to={`/directory/${item.id}`}
                  className="inline-flex items-center text-primary-600 hover:text-primary-700 font-medium text-sm"
                >
                  View Details <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/directory">
            <Button variant="outline">View Full Directory</Button>
          </Link>
        </div>
      </Section>

      {/* 7. Testimonials (Live from DB) */}
      <Section bgColor="bg-primary-600" className="text-white relative overflow-hidden">
        <div className="text-center mb-12 relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">What Visitors Say</h2>
          <p className="text-primary-100 max-w-3xl mx-auto mb-5">
            Hear from travelers who have experienced the magic of Emerald Valley.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStoryMsg(null);
              setStoryOpen(true);
            }}
            className="border-white text-white hover:bg-white hover:text-primary-700"
          >
            Share Your Story
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-300 text-amber-300" />
                  ))}
                </div>
                <p className="text-white mb-6 italic text-sm leading-relaxed">"{t.comment}"</p>
              </div>
              <div className="flex items-center gap-3">
                {t.authorAvatar ? (
                  <img
                    src={t.authorAvatar}
                    alt={t.authorName}
                    className="w-11 h-11 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-primary-400 text-white font-semibold flex items-center justify-center">
                    {t.authorName.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="font-medium text-white font-sans text-sm">{t.authorName}</h4>
                  {t.authorLocation && (
                    <p className="text-primary-100 text-xs">{t.authorLocation}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 8. CTA Section */}
      <section className="py-20 bg-secondary-700 text-white text-center">
        <div className="container-custom max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-bold mb-6 leading-tight text-white">
            Ready to Experience the Magic of Emerald Valley?
          </h2>
          <p className="text-lg text-gray-200 mb-8 max-w-3xl mx-auto">
            Plan your visit today and discover the perfect blend of natural beauty, cultural
            heritage, and authentic village life.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/tourism">
              <Button variant="accent" size="lg">
                Explore Attractions
              </Button>
            </Link>
            <Link to="/services/tourist-info">
              <Button
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white hover:text-secondary-700"
              >
                Request Information
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Share Story Modal */}
      <ModalDialog open={storyOpen} onClose={() => setStoryOpen(false)} title="Share Your Emerald Valley Story">
        <form onSubmit={handleStorySubmit} className="space-y-4">
          <div className="visually-hidden" aria-hidden="true">
            <input
              tabIndex={-1}
              autoComplete="off"
              value={storyForm.website}
              onChange={(e) => setStoryForm({ ...storyForm, website: e.target.value })}
              name="website"
            />
          </div>
          <div>
            <label htmlFor="story-name" className="form-label">
              Your Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="story-name"
              className="form-input"
              required
              value={storyForm.authorName}
              onChange={(e) => setStoryForm({ ...storyForm, authorName: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="story-loc" className="form-label">
              City / Country
            </label>
            <input
              id="story-loc"
              className="form-input"
              placeholder="e.g., Jakarta, Indonesia"
              value={storyForm.authorLocation}
              onChange={(e) => setStoryForm({ ...storyForm, authorLocation: e.target.value })}
            />
          </div>
          <fieldset>
            <legend className="form-label">Rating</legend>
            <div className="flex gap-3">
              {[5, 4, 3, 2, 1].map((n) => (
                <label key={n} className="inline-flex items-center gap-1.5 cursor-pointer text-sm">
                  <input
                    type="radio"
                    name="rating"
                    checked={storyForm.rating === n}
                    onChange={() => setStoryForm({ ...storyForm, rating: n })}
                  />
                  {n} ★
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="story-comment" className="form-label">
              Your Experience <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="story-comment"
              rows={4}
              minLength={10}
              required
              className="form-input"
              value={storyForm.comment}
              onChange={(e) => setStoryForm({ ...storyForm, comment: e.target.value })}
            />
          </div>
          {storyMsg && (
            <p
              role="status"
              aria-live="polite"
              className={`text-sm p-3 rounded-lg ${
                storyMsg.type === "ok"
                  ? "bg-primary-50 text-primary-800"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {storyMsg.text}
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setStoryOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={storySaving}>
              {storySaving ? "Submitting…" : "Submit Story"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </main>
  );
};
