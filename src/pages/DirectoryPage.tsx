import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Filter, Mail, MapPin, Phone, PlusCircle, Search } from "lucide-react";
import { apiRequest } from "../lib/api";
import { Button } from "../components/Button";
import { Card, CardBody, CardHeader, Section, SectionTitle } from "../components/UI";
import { ModalDialog } from "../components/ModalDialog";
import type { DirectoryCategory, DirectoryListing } from "../types";

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "business", label: "Businesses" },
  { value: "farm", label: "Farms" },
  { value: "artisan", label: "Artisans" },
  { value: "resident", label: "Residents" },
];

export const DirectoryPage: React.FC = () => {
  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "business" as DirectoryCategory,
    description: "",
    phone: "",
    email: "",
    address: "",
    openingHours: "",
    products: "",
    image: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<{ listings: DirectoryListing[] }>(`/api/directory?${params.toString()}`)
      .then((res) => setListings(res.listings))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/directory", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMsg({ type: "ok", text: res.message });
      setForm({
        name: "",
        category: "business",
        description: "",
        phone: "",
        email: "",
        address: "",
        openingHours: "",
        products: "",
        image: "",
      });
    } catch (err) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "Submission failed." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Village Directory</h1>
            <p className="text-xl text-gray-200">
              Connect with local businesses, farmers, artisans, and residents of our vibrant community.
            </p>
          </div>
          <Button
            variant="accent"
            onClick={() => {
              setMsg(null);
              setModalOpen(true);
            }}
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Submit Your Listing
          </Button>
        </div>
      </section>

      <Section bgColor="bg-white">
        <SectionTitle
          title="Business Locations"
          subtitle="Find local businesses, farms, and studios across Emerald Valley."
        />
        <div className="h-[460px] rounded-lg overflow-hidden shadow-lg border border-gray-200">
          <MapContainer center={[34.0522, -118.2437]} zoom={14} scrollWheelZoom={false}>
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {listings
              .filter((r) => r.lat && r.lng)
              .map((r) => (
                <Marker key={r.id} position={[r.lat!, r.lng!]}>
                  <Popup>
                    <div className="p-1 min-w-[160px]">
                      <h3 className="font-semibold text-base text-gray-900">{r.name}</h3>
                      <p className="text-xs text-gray-600 capitalize mb-2">{r.category}</p>
                      <Link
                        to={`/directory/${r.id}`}
                        className="text-xs font-medium text-primary-600 hover:underline"
                      >
                        View Profile &amp; Contact →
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
            title="Directory Listings"
            subtitle="Browse verified community members and send inquiries directly."
            center={false}
            className="mb-0"
          />
          <search className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="dir-search" className="visually-hidden">Search directory</label>
              <input
                id="dir-search"
                type="search"
                placeholder="Search listings…"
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
          <div className="py-16 text-center text-gray-500">Loading directory…</div>
        ) : listings.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No listings found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {listings.map((item) => (
              <Card key={item.id} className="h-full flex flex-col">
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
                  <p className="text-gray-600 text-sm mb-4 flex-grow">{item.description}</p>
                  <div className="space-y-1.5 text-xs text-gray-600 mb-4">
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
                  {item.products.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {item.products.slice(0, 4).map((p) => (
                        <span key={p} className="bg-primary-50 text-primary-700 px-2 py-0.5 rounded text-xs">
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
                  <Link to={`/directory/${item.id}`} className="w-full">
                    <Button variant="primary" className="w-full">
                      View Details &amp; Inquire
                    </Button>
                  </Link>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Section>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit a Village Directory Listing"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-600">
            New submissions are reviewed by the Village Office before appearing publicly.
          </p>
          <div>
            <label htmlFor="dl-name" className="form-label">Business / Family Name *</label>
            <input
              id="dl-name"
              required
              className="form-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <fieldset>
            <legend className="form-label">Category *</legend>
            <div className="flex flex-wrap gap-3 text-sm">
              {(["business", "farm", "artisan", "resident"] as DirectoryCategory[]).map((cat) => (
                <label key={cat} className="inline-flex items-center gap-1.5 capitalize cursor-pointer">
                  <input
                    type="radio"
                    name="dirCategory"
                    checked={form.category === cat}
                    onChange={() => setForm({ ...form, category: cat })}
                  />
                  {cat}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="dl-desc" className="form-label">Description *</label>
            <textarea
              id="dl-desc"
              rows={3}
              required
              className="form-input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dl-phone" className="form-label">Phone</label>
              <input
                id="dl-phone"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="dl-email" className="form-label">Email</label>
              <input
                id="dl-email"
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label htmlFor="dl-addr" className="form-label">Address</label>
            <input
              id="dl-addr"
              className="form-input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="dl-products" className="form-label">Products / Services (comma-separated)</label>
            <input
              id="dl-products"
              className="form-input"
              placeholder="Handmade ceramics, pottery classes"
              value={form.products}
              onChange={(e) => setForm({ ...form, products: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="dl-img" className="form-label">Photo URL (optional)</label>
            <input
              id="dl-img"
              type="url"
              className="form-input"
              placeholder="https://..."
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
            />
          </div>
          {msg && (
            <p
              role="status"
              className={`text-sm p-3 rounded-lg ${
                msg.type === "ok" ? "bg-primary-50 text-primary-800" : "bg-red-50 text-red-700"
              }`}
            >
              {msg.text}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Listing"}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </main>
  );
};
