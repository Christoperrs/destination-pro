import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, Printer, Users } from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";
import { Section } from "../components/UI";
import { StatusBadge } from "../components/StatusBadge";
import type { EventRsvp, VillageEvent } from "../types";

export const EventDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState<VillageEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    attendeeName: user?.fullName || "",
    attendeeEmail: user?.email || "",
    attendeePhone: user?.phone || "",
    ticketsCount: 1,
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [rsvp, setRsvp] = useState<EventRsvp | null>(null);

  const loadEvent = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ event: VillageEvent }>(`/api/events/${id}`);
      setEvent(res.event);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Event not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        attendeeName: f.attendeeName || user.fullName,
        attendeeEmail: f.attendeeEmail || user.email,
        attendeePhone: f.attendeePhone || user.phone || "",
      }));
    }
  }, [user]);

  if (loading) {
    return <div className="pt-32 pb-20 text-center text-gray-500">Loading event details…</div>;
  }

  if (error || !event) {
    return (
      <div className="pt-32 pb-20 container-custom text-center">
        <h1 className="text-3xl font-bold mb-4">Event Not Found</h1>
        <p className="text-gray-600 mb-6">{error}</p>
        <Link to="/events"><Button>Back to Events</Button></Link>
      </div>
    );
  }

  const remaining = Math.max(0, event.capacity - event.registeredCount);
  const pct = Math.min(100, Math.round((event.registeredCount / Math.max(1, event.capacity)) * 100));
  const totalCost = event.ticketPrice * form.ticketsCount;

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const res = await apiRequest<{ rsvp: EventRsvp }>("/api/event-rsvps", {
        method: "POST",
        body: JSON.stringify({ eventId: event.id, ...form }),
      });
      setRsvp(res.rsvp);
      await loadEvent();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not complete RSVP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.75)), url(${event.image})`,
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <Link to="/events" className="inline-flex items-center text-sm text-gray-200 hover:text-white mb-4">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to All Events
          </Link>
          <span className="inline-block bg-primary-500 text-white px-3 py-1 rounded-full text-xs font-medium capitalize mb-3">
            {event.category}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{event.title}</h1>
          <div className="flex flex-wrap gap-5 text-sm text-gray-200">
            <span className="flex items-center"><Calendar className="w-4 h-4 mr-1.5" /> {formatDate(event.eventDate)}</span>
            <span className="flex items-center"><Clock className="w-4 h-4 mr-1.5" /> {event.timeRange}</span>
            <span className="flex items-center"><MapPin className="w-4 h-4 mr-1.5" /> {event.location}</span>
          </div>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold mb-4 text-gray-900">About This Event</h2>
              <p className="text-gray-700 leading-relaxed mb-6">{event.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg">
                <div>
                  <span className="block text-gray-500 text-xs">Organizer</span>
                  <span className="font-semibold text-gray-900">{event.organizer}</span>
                </div>
                <div>
                  <span className="block text-gray-500 text-xs">Admission</span>
                  <span className="font-semibold text-primary-700">
                    {event.ticketPrice === 0 ? "Free Admission" : `${formatCurrency(event.ticketPrice)} per ticket`}
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="flex items-center gap-1.5 font-medium text-gray-700">
                    <Users className="w-4 h-4 text-primary-600" /> Attendance Capacity
                  </span>
                  <span className="text-gray-600">
                    {event.registeredCount} / {event.capacity} reserved ({remaining} left)
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${remaining === 0 ? "bg-red-500" : "bg-primary-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>

            {event.lat && event.lng && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                <h2 className="text-2xl font-bold mb-4 text-gray-900">Venue Location</h2>
                <div className="h-[340px] rounded-lg overflow-hidden border border-gray-200">
                  <MapContainer center={[event.lat, event.lng]} zoom={15} scrollWheelZoom={false}>
                    <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[event.lat, event.lng]}>
                      <Popup>{event.location}</Popup>
                    </Marker>
                  </MapContainer>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-200 sticky top-24">
            {rsvp ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary-700">
                  <CheckCircle2 className="w-7 h-7" />
                  <h2 className="text-xl font-bold">RSVP Confirmed!</h2>
                </div>
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pass Code:</span>
                    <span className="font-mono font-bold text-primary-800">{rsvp.rsvpRef}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Attendee:</span>
                    <span>{rsvp.attendeeName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tickets:</span>
                    <span>{rsvp.ticketsCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <StatusBadge value={rsvp.status} />
                  </div>
                  <div className="flex justify-between pt-2 border-t border-primary-200 font-bold">
                    <span>Total:</span>
                    <span>{rsvp.totalAmount === 0 ? "Free" : formatCurrency(rsvp.totalAmount)}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 no-print">
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="w-4 h-4 mr-2" /> Print Event Pass
                  </Button>
                  <Button onClick={() => setRsvp(null)}>Register Another Guest</Button>
                </div>
              </div>
            ) : remaining === 0 ? (
              <div className="text-center py-6 space-y-3">
                <h2 className="text-xl font-bold text-red-700">Event Full</h2>
                <p className="text-sm text-gray-600">
                  All {event.capacity} seats have been reserved. Check back if seats open up from cancellations.
                </p>
                <Link to="/events"><Button variant="outline" className="w-full">Browse Other Events</Button></Link>
              </div>
            ) : (
              <form onSubmit={handleRsvp} className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Reserve Your Seat</h2>
                <div>
                  <label htmlFor="rsvp-name" className="form-label">Full Name *</label>
                  <input
                    id="rsvp-name"
                    required
                    autoComplete="name"
                    className="form-input"
                    value={form.attendeeName}
                    onChange={(e) => setForm({ ...form, attendeeName: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rsvp-email" className="form-label">Email Address *</label>
                  <input
                    id="rsvp-email"
                    type="email"
                    required
                    autoComplete="email"
                    className="form-input"
                    value={form.attendeeEmail}
                    onChange={(e) => setForm({ ...form, attendeeEmail: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rsvp-phone" className="form-label">Phone Number</label>
                  <input
                    id="rsvp-phone"
                    type="tel"
                    autoComplete="tel"
                    className="form-input"
                    value={form.attendeePhone}
                    onChange={(e) => setForm({ ...form, attendeePhone: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="rsvp-count" className="form-label">
                    Number of Tickets (max {Math.min(20, remaining)}) *
                  </label>
                  <input
                    id="rsvp-count"
                    type="number"
                    min={1}
                    max={Math.min(20, remaining)}
                    required
                    className="form-input"
                    value={form.ticketsCount}
                    onChange={(e) =>
                      setForm({ ...form, ticketsCount: Math.max(1, Number(e.target.value || 1)) })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="rsvp-notes" className="form-label">Notes (dietary, accessibility)</label>
                  <textarea
                    id="rsvp-notes"
                    rows={2}
                    className="form-input"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
                <div className="bg-gray-50 p-3 rounded-lg flex justify-between font-bold text-gray-900">
                  <span>Total</span>
                  <span>{totalCost === 0 ? "Free" : formatCurrency(totalCost)}</span>
                </div>
                {formError && (
                  <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">
                    {formError}
                  </p>
                )}
                <Button type="submit" disabled={submitting} className="w-full" size="lg">
                  {submitting ? "Reserving…" : "Confirm RSVP"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </Section>
    </main>
  );
};
