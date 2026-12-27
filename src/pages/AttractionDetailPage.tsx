import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Printer,
  Star,
  Users,
} from "lucide-react";
import { apiRequest, formatCurrency, formatDate, getTodayPlusDays } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";
import { Section } from "../components/UI";
import { StatusBadge } from "../components/StatusBadge";
import type { Attraction, Review, TourBooking } from "../types";

export const AttractionDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [attraction, setAttraction] = useState<Attraction | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Booking form state
  const [form, setForm] = useState({
    visitorName: user?.fullName || "",
    visitorEmail: user?.email || "",
    visitorPhone: user?.phone || "",
    visitDate: getTodayPlusDays(3),
    timeSlot: "morning" as "morning" | "afternoon",
    visitorsCount: 2,
    includeGuide: false,
    specialNotes: "",
    payNow: true,
    paymentMethod: "qris",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [createdBooking, setCreatedBooking] = useState<TourBooking | null>(null);

  // Review form state
  const [revForm, setRevForm] = useState({
    authorName: user?.fullName || "",
    authorLocation: "",
    rating: 5,
    comment: "",
    website: "",
  });
  const [revMsg, setRevMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ attraction: Attraction; reviews: Review[] }>(
        `/api/attractions/${id}`
      );
      setAttraction(res.attraction);
      setReviews(res.reviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Attraction not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        visitorName: f.visitorName || user.fullName,
        visitorEmail: f.visitorEmail || user.email,
        visitorPhone: f.visitorPhone || user.phone || "",
      }));
      setRevForm((r) => ({ ...r, authorName: r.authorName || user.fullName }));
    }
  }, [user]);

  if (loading) {
    return <div className="pt-32 pb-20 text-center text-gray-500">Loading attraction details…</div>;
  }

  if (error || !attraction) {
    return (
      <div className="pt-32 pb-20 container-custom text-center">
        <h1 className="text-3xl font-bold mb-4">Attraction Not Found</h1>
        <p className="text-gray-600 mb-6">{error}</p>
        <Link to="/tourism"><Button>Back to Attractions</Button></Link>
      </div>
    );
  }

  const totalEstimate =
    attraction.entryFee * form.visitorsCount + (form.includeGuide ? attraction.guideFee : 0);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingSubmitting(true);
    setBookingError("");
    try {
      const res = await apiRequest<{ booking: TourBooking }>("/api/tour-bookings", {
        method: "POST",
        body: JSON.stringify({
          attractionId: attraction.id,
          ...form,
        }),
      });
      setCreatedBooking(res.booking);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ attractionId: attraction.id, ...revForm }),
      });
      setRevMsg({ type: "ok", text: res.message });
      setRevForm({ authorName: user?.fullName || "", authorLocation: "", rating: 5, comment: "", website: "" });
      await loadData();
    } catch (err) {
      setRevMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to post review." });
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0.75)), url(${attraction.image})`,
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <Link to="/tourism" className="inline-flex items-center text-sm text-gray-200 hover:text-white mb-4">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to All Attractions
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="bg-primary-500 text-white px-3 py-1 rounded-full text-xs font-medium capitalize">
              {attraction.category}
            </span>
            <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              {attraction.ratingAvg.toFixed(1)} ({attraction.reviewCount} reviews)
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-3">{attraction.name}</h1>
          <div className="flex flex-wrap gap-5 text-sm text-gray-200">
            <span className="flex items-center">
              <Clock className="w-4 h-4 mr-1.5" /> {attraction.openingHours}
            </span>
            <span className="flex items-center">
              <Users className="w-4 h-4 mr-1.5" /> Max {attraction.maxDailyVisitors} visitors / day
            </span>
          </div>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
          {/* Details & Reviews */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold mb-4 text-gray-900">About This Destination</h2>
              <p className="text-gray-700 leading-relaxed mb-6">{attraction.description}</p>

              {attraction.highlights.length > 0 && (
                <>
                  <h3 className="text-lg font-semibold mb-3 text-gray-900">Highlights</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                    {attraction.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2 text-sm text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-primary-600 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-primary-50 border border-primary-100">
                <div>
                  <span className="block text-xs text-gray-600">Entry Fee</span>
                  <span className="text-lg font-bold text-primary-800">
                    {attraction.entryFee === 0 ? "Free" : formatCurrency(attraction.entryFee)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-gray-600">Optional Local Guide</span>
                  <span className="text-lg font-bold text-primary-800">
                    {formatCurrency(attraction.guideFee)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-gray-600">Daily Capacity</span>
                  <span className="text-lg font-bold text-primary-800">
                    {attraction.maxDailyVisitors} guests
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold mb-4 text-gray-900">Location Map</h2>
              <div className="h-[340px] rounded-lg overflow-hidden border border-gray-200">
                <MapContainer center={[attraction.lat, attraction.lng]} zoom={15} scrollWheelZoom={false}>
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[attraction.lat, attraction.lng]}>
                    <Popup>{attraction.name}</Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold mb-6 text-gray-900">
                Visitor Reviews ({reviews.length})
              </h2>

              <div className="space-y-4 mb-8">
                {reviews.length === 0 ? (
                  <p className="text-gray-500 text-sm">Be the first to review {attraction.name}.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div>
                          <span className="font-semibold text-gray-900">{r.authorName}</span>
                          {r.authorLocation && (
                            <span className="text-xs text-gray-500 ml-2">{r.authorLocation}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: r.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleReviewSubmit} className="space-y-4 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Write a Review</h3>
                <div className="visually-hidden" aria-hidden="true">
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={revForm.website}
                    onChange={(e) => setRevForm({ ...revForm, website: e.target.value })}
                    name="website"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="rev-name" className="form-label">Your Name *</label>
                    <input
                      id="rev-name"
                      required
                      className="form-input"
                      value={revForm.authorName}
                      onChange={(e) => setRevForm({ ...revForm, authorName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="rev-loc" className="form-label">Location</label>
                    <input
                      id="rev-loc"
                      className="form-input"
                      placeholder="City, Country"
                      value={revForm.authorLocation}
                      onChange={(e) => setRevForm({ ...revForm, authorLocation: e.target.value })}
                    />
                  </div>
                </div>
                <fieldset>
                  <legend className="form-label">Rating</legend>
                  <div className="flex gap-4">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <label key={n} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name="rev-rating"
                          checked={revForm.rating === n}
                          onChange={() => setRevForm({ ...revForm, rating: n })}
                        />
                        {n} ★
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="rev-comment" className="form-label">Comment *</label>
                  <textarea
                    id="rev-comment"
                    required
                    minLength={10}
                    rows={3}
                    className="form-input"
                    value={revForm.comment}
                    onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                  />
                </div>
                {revMsg && (
                  <p role="status" className={`text-sm ${revMsg.type === "ok" ? "text-primary-700" : "text-red-600"}`}>
                    {revMsg.text}
                  </p>
                )}
                <Button type="submit" disabled={revSubmitting}>
                  {revSubmitting ? "Posting…" : "Post Review"}
                </Button>
              </form>
            </div>
          </div>

          {/* Tour Booking Card */}
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-200 sticky top-24">
            {createdBooking ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary-700">
                  <CheckCircle2 className="w-7 h-7" />
                  <h2 className="text-xl font-bold">Booking Confirmed!</h2>
                </div>
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Reference:</span>
                    <span className="font-mono font-bold text-primary-800">{createdBooking.bookingRef}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Date:</span>
                    <span>{formatDate(createdBooking.visitDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Slot:</span>
                    <span className="capitalize">{createdBooking.timeSlot}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Guests:</span>
                    <span>{createdBooking.visitorsCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <StatusBadge value={createdBooking.status} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment:</span>
                    <StatusBadge value={createdBooking.paymentStatus} />
                  </div>
                  <div className="flex justify-between pt-2 border-t border-primary-200 font-bold text-base">
                    <span>Total:</span>
                    <span>{createdBooking.totalAmount === 0 ? "Free" : formatCurrency(createdBooking.totalAmount)}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 no-print">
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="w-4 h-4 mr-2" /> Print Ticket
                  </Button>
                  <Link to="/track">
                    <Button variant="secondary" className="w-full">
                      Track Status
                    </Button>
                  </Link>
                  <Button variant="primary" onClick={() => setCreatedBooking(null)}>
                    Book Another Visit
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBook} className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Book a Visit / Tour</h2>
                <p className="text-xs text-gray-600">
                  Instant reservation with daily capacity protection and printable e-ticket.
                </p>

                <div>
                  <label htmlFor="bk-name" className="form-label">Full Name *</label>
                  <input
                    id="bk-name"
                    required
                    autoComplete="name"
                    className="form-input"
                    value={form.visitorName}
                    onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="bk-email" className="form-label">Email Address *</label>
                  <input
                    id="bk-email"
                    type="email"
                    required
                    autoComplete="email"
                    className="form-input"
                    value={form.visitorEmail}
                    onChange={(e) => setForm({ ...form, visitorEmail: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="bk-phone" className="form-label">Phone Number</label>
                  <input
                    id="bk-phone"
                    type="tel"
                    autoComplete="tel"
                    className="form-input"
                    value={form.visitorPhone}
                    onChange={(e) => setForm({ ...form, visitorPhone: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bk-date" className="form-label">Visit Date *</label>
                    <input
                      id="bk-date"
                      type="date"
                      required
                      min={getTodayPlusDays(0)}
                      className="form-input"
                      value={form.visitDate}
                      onChange={(e) => setForm({ ...form, visitDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-count" className="form-label">Visitors *</label>
                    <input
                      id="bk-count"
                      type="number"
                      min={1}
                      max={50}
                      required
                      className="form-input"
                      value={form.visitorsCount}
                      onChange={(e) =>
                        setForm({ ...form, visitorsCount: Math.max(1, Number(e.target.value || 1)) })
                      }
                    />
                  </div>
                </div>

                <fieldset>
                  <legend className="form-label">Time Slot *</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "morning", label: "Morning", sub: "8 AM – 12 PM" },
                      { value: "afternoon", label: "Afternoon", sub: "1 PM – 5 PM" },
                    ].map((s) => (
                      <label
                        key={s.value}
                        className={`p-2.5 rounded-lg border cursor-pointer text-xs ${
                          form.timeSlot === s.value
                            ? "border-primary-600 bg-primary-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="timeSlot"
                          checked={form.timeSlot === s.value}
                          onChange={() =>
                            setForm({ ...form, timeSlot: s.value as "morning" | "afternoon" })
                          }
                          className="mr-1.5"
                        />
                        <span className="font-semibold">{s.label}</span>
                        <span className="block text-gray-500 pl-4">{s.sub}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-50 border border-gray-200 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={form.includeGuide}
                    onChange={(e) => setForm({ ...form, includeGuide: e.target.checked })}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium text-gray-900">
                      Add Certified Local Guide (+{formatCurrency(attraction.guideFee)})
                    </span>
                    <span className="block text-xs text-gray-500">
                      Private historical &amp; cultural storytelling for your group.
                    </span>
                  </span>
                </label>

                {totalEstimate > 0 && (
                  <>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.payNow}
                        onChange={(e) => setForm({ ...form, payNow: e.target.checked })}
                      />
                      <span>Pay online now for instant confirmation</span>
                    </label>
                    {form.payNow && (
                      <fieldset>
                        <legend className="form-label">Payment Method</legend>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {[
                            { value: "qris", label: "QRIS" },
                            { value: "bank_transfer", label: "Bank Transfer" },
                            { value: "credit_card", label: "Credit Card" },
                            { value: "e_wallet", label: "E-Wallet" },
                          ].map((m) => (
                            <label
                              key={m.value}
                              className={`p-2 rounded-md border cursor-pointer ${
                                form.paymentMethod === m.value
                                  ? "border-primary-600 bg-primary-50"
                                  : "border-gray-200"
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={form.paymentMethod === m.value}
                                onChange={() => setForm({ ...form, paymentMethod: m.value })}
                                className="mr-1.5"
                              />
                              {m.label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                  </>
                )}

                <div>
                  <label htmlFor="bk-notes" className="form-label">Special Notes</label>
                  <textarea
                    id="bk-notes"
                    rows={2}
                    className="form-input"
                    placeholder="Accessibility needs, languages, etc."
                    value={form.specialNotes}
                    onChange={(e) => setForm({ ...form, specialNotes: e.target.value })}
                  />
                </div>

                <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
                  <div className="flex justify-between text-gray-600">
                    <span>Entry ({form.visitorsCount} × {formatCurrency(attraction.entryFee)})</span>
                    <span>{formatCurrency(attraction.entryFee * form.visitorsCount)}</span>
                  </div>
                  {form.includeGuide && (
                    <div className="flex justify-between text-gray-600">
                      <span>Local Guide</span>
                      <span>{formatCurrency(attraction.guideFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-gray-900 pt-1.5 border-t border-gray-200 text-base">
                    <span>Total Due</span>
                    <span>{totalEstimate === 0 ? "Free" : formatCurrency(totalEstimate)}</span>
                  </div>
                </div>

                {bookingError && (
                  <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">
                    {bookingError}
                  </p>
                )}

                <Button type="submit" disabled={bookingSubmitting} className="w-full" size="lg">
                  {bookingSubmitting
                    ? "Confirming…"
                    : totalEstimate === 0
                    ? "Reserve Free Visit"
                    : form.payNow
                    ? `Pay ${formatCurrency(totalEstimate)} & Book`
                    : `Reserve Visit (${formatCurrency(totalEstimate)} due)`}
                </Button>
              </form>
            )}
          </div>
        </div>
      </Section>
    </main>
  );
};
