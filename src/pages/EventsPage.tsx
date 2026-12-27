import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Filter, MapPin, Search, Users } from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../lib/api";
import { Button } from "../components/Button";
import { Card, CardBody, CardHeader, Section, SectionTitle } from "../components/UI";
import type { VillageEvent } from "../types";

const CATEGORIES = [
  { value: "", label: "All Events" },
  { value: "cultural", label: "Cultural" },
  { value: "community", label: "Community" },
  { value: "religious", label: "Religious" },
  { value: "recreational", label: "Recreational" },
];

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<VillageEvent[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<{ events: VillageEvent[] }>(`/api/events?${params.toString()}`)
      .then((res) => setEvents(res.events))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  const featured = !category && !search.trim() ? events.find((e) => e.isFeatured) || events[0] : null;
  const gridEvents = featured ? events.filter((e) => e.id !== featured.id) : events;

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/2263436/pexels-photo-2263436.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Village Events</h1>
            <p className="text-xl text-gray-200">
              Experience vibrant cultural celebrations, community gatherings, and reserve your seats online.
            </p>
          </div>
        </div>
      </section>

      {featured && (
        <Section bgColor="bg-white">
          <SectionTitle
            title="Featured Event"
            subtitle="Don't miss our most anticipated upcoming celebration."
          />
          <div className="bg-gradient-to-r from-primary-50 to-white rounded-xl overflow-hidden shadow-xl border border-primary-100 md:flex">
            <div className="md:w-2/5 shrink-0">
              <img
                src={featured.image}
                alt={featured.title}
                className="w-full h-72 md:h-full object-cover"
              />
            </div>
            <div className="p-8 md:w-3/5">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full text-xs font-medium capitalize">
                  {featured.category}
                </span>
                <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-medium">
                  {featured.ticketPrice === 0 ? "Free Admission" : formatCurrency(featured.ticketPrice)}
                </span>
              </div>
              <h2 className="text-3xl font-bold mb-4 text-gray-900">{featured.title}</h2>
              <p className="text-gray-600 mb-6">{featured.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-3.5 rounded-lg shadow-sm border border-gray-100">
                  <div className="flex items-center text-primary-600 text-xs font-medium mb-1">
                    <Calendar className="w-4 h-4 mr-1.5" /> Date
                  </div>
                  <p className="text-sm font-medium">{formatDate(featured.eventDate)}</p>
                </div>
                <div className="bg-white p-3.5 rounded-lg shadow-sm border border-gray-100">
                  <div className="flex items-center text-primary-600 text-xs font-medium mb-1">
                    <Clock className="w-4 h-4 mr-1.5" /> Time
                  </div>
                  <p className="text-sm font-medium">{featured.timeRange}</p>
                </div>
                <div className="bg-white p-3.5 rounded-lg shadow-sm border border-gray-100">
                  <div className="flex items-center text-primary-600 text-xs font-medium mb-1">
                    <MapPin className="w-4 h-4 mr-1.5" /> Location
                  </div>
                  <p className="text-sm font-medium">{featured.location}</p>
                </div>
              </div>
              <Link to={`/events/${featured.id}`}>
                <Button variant="primary" size="lg">
                  View Details &amp; RSVP ({Math.max(0, featured.capacity - featured.registeredCount)} seats left)
                </Button>
              </Link>
            </div>
          </div>
        </Section>
      )}

      <Section bgColor="bg-gray-50">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
          <SectionTitle
            title="Upcoming Events"
            subtitle="Reserve spots for festivals, workshops, and community activities."
            center={false}
            className="mb-0"
          />
          <search className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="events-search" className="visually-hidden">Search events</label>
              <input
                id="events-search"
                type="search"
                placeholder="Search events…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 min-w-[210px]"
              />
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <Filter className="w-4 h-4 text-gray-500 hidden sm:block" />
              {CATEGORIES.map((c) => (
                <button
                  key={c.value || "all"}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                    category === c.value
                      ? "bg-primary-500 text-white"
                      : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </search>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500">Loading events…</div>
        ) : gridEvents.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No events match your current filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {gridEvents.map((ev) => {
              const seatsLeft = Math.max(0, ev.capacity - ev.registeredCount);
              return (
                <Card key={ev.id} className="h-full flex flex-col">
                  <div className="h-48 overflow-hidden relative">
                    <img
                      src={ev.image}
                      alt={ev.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 right-3 bg-white/90 text-gray-900 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      {ev.ticketPrice === 0 ? "Free" : formatCurrency(ev.ticketPrice)}
                    </span>
                  </div>
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-2 text-xs">
                      <span className="bg-primary-50 text-primary-800 px-2.5 py-0.5 rounded-full font-medium capitalize">
                        {ev.category}
                      </span>
                      <span className="text-gray-300">•</span>
                      <span className="text-gray-500 flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1" />
                        {formatDate(ev.eventDate)}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900">{ev.title}</h3>
                  </CardHeader>
                  <CardBody className="flex-grow flex flex-col">
                    <p className="text-gray-600 text-sm mb-4 flex-grow">{ev.description}</p>
                    <div className="space-y-1.5 text-xs text-gray-500 mb-5">
                      <div className="flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-2 text-primary-500" />
                        <span>{ev.timeRange}</span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="w-3.5 h-3.5 mr-2 text-primary-500" />
                        <span>{ev.location}</span>
                      </div>
                      <div className="flex items-center font-medium text-primary-700">
                        <Users className="w-3.5 h-3.5 mr-2" />
                        <span>{seatsLeft} / {ev.capacity} seats available</span>
                      </div>
                    </div>
                    <Link to={`/events/${ev.id}`} className="w-full">
                      <Button variant="primary" className="w-full">
                        {seatsLeft === 0 ? "View Details (Full)" : "Event Details & RSVP"}
                      </Button>
                    </Link>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </Section>
    </main>
  );
};
