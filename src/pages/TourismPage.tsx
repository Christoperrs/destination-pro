import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Clock, Filter, MapPin, Search, Star } from "lucide-react";
import { apiRequest, formatCurrency } from "../lib/api";
import { Button } from "../components/Button";
import { Card, CardBody, CardHeader, Section, SectionTitle } from "../components/UI";
import type { Attraction } from "../types";

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "natural", label: "Natural" },
  { value: "cultural", label: "Cultural" },
  { value: "historical", label: "Historical" },
  { value: "recreational", label: "Recreational" },
];

export const TourismPage: React.FC = () => {
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<{ attractions: Attraction[] }>(`/api/attractions?${params.toString()}`)
      .then((res) => setAttractions(res.attractions))
      .catch(() => setAttractions([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/2662116/pexels-photo-2662116.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Discover Our Attractions</h1>
            <p className="text-xl text-gray-200">
              Explore natural wonders, cultural landmarks, and historical sites — and book guided visits online.
            </p>
          </div>
        </div>
      </section>

      <Section bgColor="bg-white">
        <SectionTitle
          title="Interactive Map"
          subtitle="Navigate through our village's key attractions and plan your visit efficiently."
        />
        <div className="h-[460px] rounded-lg overflow-hidden shadow-lg border border-gray-200">
          <MapContainer center={[34.0522, -118.2437]} zoom={14} scrollWheelZoom={false}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {attractions.map((item) => (
              <Marker key={item.id} position={[item.lat, item.lng]}>
                <Popup>
                  <div className="p-1 min-w-[160px]">
                    <h3 className="font-semibold text-base text-gray-900">{item.name}</h3>
                    <p className="text-xs text-gray-600 capitalize mb-2">{item.category}</p>
                    <Link
                      to={`/tourism/${item.id}`}
                      className="text-xs font-medium text-primary-600 hover:underline"
                    >
                      View Details &amp; Book →
                    </Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </Section>

      <Section bgColor="bg-gray-50">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
          <SectionTitle
            title="Explore Attractions"
            subtitle="Filter by category or search for your next Emerald Valley experience."
            center={false}
            className="mb-0"
          />

          <search className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="attraction-search" className="visually-hidden">
                Search attractions
              </label>
              <input
                id="attraction-search"
                type="search"
                placeholder="Search attractions…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 min-w-[220px]"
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
          <div className="py-16 text-center text-gray-500">Loading attractions…</div>
        ) : attractions.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600 mb-3">No attractions matched your filter.</p>
            <Button variant="outline" size="sm" onClick={() => { setCategory(""); setSearch(""); }}>
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {attractions.map((item) => (
              <Card key={item.id} className="h-full flex flex-col">
                <div className="h-56 overflow-hidden relative">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <span className="absolute top-3 right-3 bg-gray-900/75 text-white px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.ratingAvg.toFixed(1)} ({item.reviewCount})
                  </span>
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-block bg-primary-50 text-primary-800 px-3 py-0.5 rounded-full text-xs font-medium capitalize">
                      {item.category}
                    </span>
                    <span className="font-semibold text-primary-700 text-sm">
                      {item.entryFee === 0 ? "Free Entry" : `${formatCurrency(item.entryFee)} / guest`}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">{item.name}</h3>
                </CardHeader>
                <CardBody className="flex-grow flex flex-col">
                  <p className="text-gray-600 text-sm mb-4 flex-grow">{item.description}</p>
                  <div className="space-y-1.5 text-xs text-gray-500 mb-5">
                    <div className="flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-2 text-primary-500" />
                      <span>{item.openingHours}</span>
                    </div>
                    <div className="flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-2 text-primary-500" />
                      <span>Up to {item.maxDailyVisitors} visitors daily</span>
                    </div>
                  </div>
                  <Link to={`/tourism/${item.id}`} className="w-full">
                    <Button variant="primary" className="w-full">
                      View Details &amp; Book
                    </Button>
                  </Link>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Section>
    </main>
  );
};
