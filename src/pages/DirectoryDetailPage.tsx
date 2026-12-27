import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { ArrowLeft, CheckCircle2, Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";
import { Section } from "../components/UI";
import type { DirectoryInquiry, DirectoryListing } from "../types";

export const DirectoryDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [listing, setListing] = useState<DirectoryListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    senderName: user?.fullName || "",
    senderEmail: user?.email || "",
    senderPhone: user?.phone || "",
    subject: "",
    preferredDate: "",
    message: "",
    website: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [created, setCreated] = useState<DirectoryInquiry | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ listing: DirectoryListing }>(`/api/directory/${id}`)
      .then((res) => setListing(res.listing))
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        senderName: f.senderName || user.fullName,
        senderEmail: f.senderEmail || user.email,
        senderPhone: f.senderPhone || user.phone || "",
      }));
    }
  }, [user]);

  if (loading) return <div className="pt-32 pb-20 text-center text-gray-500">Loading listing…</div>;
  if (!listing) {
    return (
      <div className="pt-32 pb-20 container-custom text-center">
        <h1 className="text-3xl font-bold mb-4">Listing Not Found</h1>
        <Link to="/directory"><Button>Back to Directory</Button></Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrMsg("");
    try {
      const res = await apiRequest<{ inquiry: DirectoryInquiry }>("/api/directory-inquiries", {
        method: "POST",
        body: JSON.stringify({ listingId: listing.id, ...form }),
      });
      setCreated(res.inquiry);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Could not send inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.75)), url(${listing.image})`,
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <Link to="/directory" className="inline-flex items-center text-sm text-gray-200 hover:text-white mb-4">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Village Directory
          </Link>
          <span className="inline-block bg-primary-500 text-white px-3 py-1 rounded-full text-xs font-medium capitalize mb-3">
            {listing.category}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold mb-2">{listing.name}</h1>
          {listing.address && <p className="text-gray-200 flex items-center text-sm"><MapPin className="w-4 h-4 mr-1.5" /> {listing.address}</p>}
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold mb-4">About {listing.name}</h2>
              <p className="text-gray-700 leading-relaxed mb-6">{listing.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg mb-6">
                {listing.phone && (
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary-600" /> {listing.phone}</div>
                )}
                {listing.email && (
                  <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-primary-600" /> {listing.email}</div>
                )}
                {listing.openingHours && (
                  <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary-600" /> {listing.openingHours}</div>
                )}
                {listing.website && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary-600" />
                    <a href={listing.website} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">
                      Visit Website
                    </a>
                  </div>
                )}
              </div>

              {listing.products.length > 0 && (
                <>
                  <h3 className="text-lg font-semibold mb-3">Products &amp; Services</h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.products.map((p) => (
                      <span key={p} className="bg-primary-50 text-primary-800 px-3 py-1 rounded-full text-sm font-medium">
                        {p}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            {listing.lat && listing.lng && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <h2 className="text-2xl font-bold mb-4">Location</h2>
                <div className="h-[340px] rounded-lg overflow-hidden border border-gray-200">
                  <MapContainer center={[listing.lat, listing.lng]} zoom={15} scrollWheelZoom={false}>
                    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[listing.lat, listing.lng]}>
                      <Popup>{listing.name}</Popup>
                    </Marker>
                  </MapContainer>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-200 sticky top-24">
            {created ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary-700">
                  <CheckCircle2 className="w-7 h-7" />
                  <h2 className="text-xl font-bold">Inquiry Sent!</h2>
                </div>
                <p className="text-sm text-gray-600">
                  Your message has been logged and forwarded to {listing.name} and the Village Office.
                </p>
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 text-sm">
                  <span className="block text-xs text-gray-600">Tracking Reference</span>
                  <span className="font-mono font-bold text-primary-800 text-base">
                    {created.inquiryRef}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <Link to="/track"><Button variant="secondary" className="w-full">Track Inquiry</Button></Link>
                  <Button variant="outline" onClick={() => setCreated(null)}>Send Another Inquiry</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Send an Inquiry</h2>
                <p className="text-xs text-gray-600">
                  Request a farm tour, workshop slot, custom order, or general information.
                </p>
                <div className="visually-hidden" aria-hidden="true">
                  <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} name="website" />
                </div>
                <div>
                  <label htmlFor="inq-name" className="form-label">Your Name *</label>
                  <input id="inq-name" required className="form-input" value={form.senderName} onChange={(e) => setForm({ ...form, senderName: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="inq-email" className="form-label">Email Address *</label>
                  <input id="inq-email" type="email" required className="form-input" value={form.senderEmail} onChange={(e) => setForm({ ...form, senderEmail: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="inq-phone" className="form-label">Phone</label>
                  <input id="inq-phone" className="form-input" value={form.senderPhone} onChange={(e) => setForm({ ...form, senderPhone: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="inq-subject" className="form-label">Subject *</label>
                  <input id="inq-subject" required placeholder="e.g., Weekend farm tour inquiry" className="form-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="inq-date" className="form-label">Preferred Date (optional)</label>
                  <input id="inq-date" type="date" className="form-input" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="inq-msg" className="form-label">Message *</label>
                  <textarea id="inq-msg" rows={4} required className="form-input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </div>
                {errMsg && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{errMsg}</p>}
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? "Sending…" : "Send Inquiry"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </Section>
    </main>
  );
};
