import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Compass, FileText, Mail, User, Wallet } from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";
import { StatusBadge } from "../components/StatusBadge";
import type { DirectoryInquiry, EventRsvp, ServiceRequest, TourBooking, UtilityPayment } from "../types";

type TabKey = "bookings" | "rsvps" | "services" | "payments" | "inquiries" | "profile";

export const AccountPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState<TabKey>("bookings");
  const [bookings, setBookings] = useState<TourBooking[]>([]);
  const [rsvps, setRsvps] = useState<EventRsvp[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [payments, setPayments] = useState<UtilityPayment[]>([]);
  const [inquiries, setInquiries] = useState<DirectoryInquiry[]>([]);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });
  const [feedback, setFeedback] = useState("");

  const loadAll = async () => {
    const [b, r, s, p, i] = await Promise.all([
      apiRequest<{ bookings: TourBooking[] }>("/api/tour-bookings").catch(() => ({ bookings: [] })),
      apiRequest<{ rsvps: EventRsvp[] }>("/api/event-rsvps").catch(() => ({ rsvps: [] })),
      apiRequest<{ requests: ServiceRequest[] }>("/api/services").catch(() => ({ requests: [] })),
      apiRequest<{ payments: UtilityPayment[] }>("/api/utility-payments").catch(() => ({ payments: [] })),
      apiRequest<{ inquiries: DirectoryInquiry[] }>("/api/directory-inquiries").catch(() => ({ inquiries: [] })),
    ]);
    setBookings(b.bookings);
    setRsvps(r.rsvps);
    setServices(s.requests);
    setPayments(p.payments);
    setInquiries(i.inquiries);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const payBooking = async (id: number) => {
    await apiRequest(`/api/tour-bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "pay", paymentMethod: "qris" }),
    });
    setFeedback("Tour booking payment completed.");
    loadAll();
  };

  const cancelBooking = async (id: number) => {
    await apiRequest(`/api/tour-bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "cancel" }),
    });
    setFeedback("Tour booking cancelled.");
    loadAll();
  };

  const cancelRsvp = async (id: number) => {
    await apiRequest(`/api/event-rsvps/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "cancel" }),
    });
    setFeedback("Event RSVP cancelled and seats released.");
    loadAll();
  };

  const cancelService = async (id: number) => {
    await apiRequest(`/api/services/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "cancel" }),
    });
    setFeedback("Service ticket cancelled.");
    loadAll();
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/api/auth/me", {
      method: "PUT",
      body: JSON.stringify(profileForm),
    });
    await refreshUser();
    setFeedback("Profile updated successfully.");
  };

  const TABS: { key: TabKey; label: string; icon: React.ElementType; count?: number }[] = [
    { key: "bookings", label: "Tour Bookings", icon: Compass, count: bookings.length },
    { key: "rsvps", label: "Event RSVPs", icon: Calendar, count: rsvps.length },
    { key: "services", label: "Service Tickets", icon: FileText, count: services.length },
    { key: "payments", label: "Utility Receipts", icon: Wallet, count: payments.length },
    { key: "inquiries", label: "Inquiries", icon: Mail, count: inquiries.length },
    { key: "profile", label: "Profile", icon: User },
  ];

  return (
    <main className="min-h-screen bg-gray-50 pt-28 pb-16">
      <div className="container-custom">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Hello, {user?.fullName}</h1>
            <p className="text-sm text-gray-600">
              {user?.email} · <span className="capitalize font-medium text-primary-700">{user?.role}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/tourism"><Button variant="outline" size="sm">Book Tour</Button></Link>
            <Link to="/services"><Button size="sm">New Service Request</Button></Link>
          </div>
        </div>

        {feedback && (
          <p role="status" className="mb-4 text-sm bg-primary-50 text-primary-800 border border-primary-200 px-4 py-3 rounded-lg">
            {feedback}
          </p>
        )}

        <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Account sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => { setTab(t.key); setFeedback(""); }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tab === t.key
                    ? "bg-primary-600 text-white"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
                {t.count !== undefined && (
                  <span className={`px-1.5 py-0.5 rounded-full text-xs ${tab === t.key ? "bg-white/20" : "bg-gray-100"}`}>
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === "bookings" && (
          <div tabIndex={0} role="region" aria-label="My tour bookings" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Attraction</th>
                  <th>Date &amp; Slot</th>
                  <th>Guests</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-500">No tour bookings yet.</td></tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.id}>
                      <th className="font-mono text-xs">{b.bookingRef}</th>
                      <td data-label="Attraction">{b.attractionName || `#${b.attractionId}`}</td>
                      <td data-label="Date & Slot">{formatDate(b.visitDate)} · {b.timeSlot}</td>
                      <td data-label="Guests">{b.visitorsCount}{b.includeGuide ? " (+guide)" : ""}</td>
                      <td data-label="Total">{b.totalAmount === 0 ? "Free" : formatCurrency(b.totalAmount)}</td>
                      <td data-label="Status">
                        <div className="flex flex-wrap gap-1">
                          <StatusBadge value={b.status} />
                          <StatusBadge value={b.paymentStatus} />
                        </div>
                      </td>
                      <td data-label="Actions">
                        <div className="flex gap-2">
                          {b.paymentStatus === "unpaid" && b.status !== "cancelled" && (
                            <Button size="sm" onClick={() => payBooking(b.id)}>Pay Now</Button>
                          )}
                          {(b.status === "pending" || b.status === "confirmed") && (
                            <Button size="sm" variant="outline" onClick={() => cancelBooking(b.id)}>Cancel</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "rsvps" && (
          <div tabIndex={0} role="region" aria-label="My event RSVPs" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Pass Code</th>
                  <th>Event</th>
                  <th>Date &amp; Venue</th>
                  <th>Tickets</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rsvps.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-500">No event RSVPs yet.</td></tr>
                ) : (
                  rsvps.map((r) => (
                    <tr key={r.id}>
                      <th className="font-mono text-xs">{r.rsvpRef}</th>
                      <td data-label="Event">{r.eventTitle || `#${r.eventId}`}</td>
                      <td data-label="Date & Venue">{formatDate(r.eventDate)} · {r.eventLocation}</td>
                      <td data-label="Tickets">{r.ticketsCount}</td>
                      <td data-label="Status"><StatusBadge value={r.status} /></td>
                      <td data-label="Actions">
                        {r.status === "confirmed" && (
                          <Button size="sm" variant="outline" onClick={() => cancelRsvp(r.id)}>Cancel</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "services" && (
          <div tabIndex={0} role="region" aria-label="My service tickets" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Ticket Ref</th>
                  <th>Service</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Admin Notes</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {services.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-500">No service requests submitted yet.</td></tr>
                ) : (
                  services.map((s) => (
                    <tr key={s.id}>
                      <th className="font-mono text-xs">{s.ticketRef}</th>
                      <td data-label="Service" className="capitalize">{s.serviceType.replace(/_/g, " ")}</td>
                      <td data-label="Subject">{s.subject}</td>
                      <td data-label="Status"><StatusBadge value={s.status} /></td>
                      <td data-label="Admin Notes" className="text-xs text-gray-600 max-w-xs">{s.adminNotes || "—"}</td>
                      <td data-label="Action">
                        {["submitted", "in_review"].includes(s.status) && (
                          <Button size="sm" variant="outline" onClick={() => cancelService(s.id)}>Cancel</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "payments" && (
          <div tabIndex={0} role="region" aria-label="My utility receipts" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Receipt Ref</th>
                  <th>Account</th>
                  <th>Utility</th>
                  <th>Period</th>
                  <th>Total Paid</th>
                  <th>Method</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-500">No utility receipts yet.</td></tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <th className="font-mono text-xs">{p.receiptRef}</th>
                      <td data-label="Account" className="font-mono text-xs">{p.accountNumber}</td>
                      <td data-label="Utility" className="capitalize">{p.utilityType.replace(/_/g, " ")}</td>
                      <td data-label="Period">{p.billingPeriod}</td>
                      <td data-label="Total Paid">{formatCurrency(p.totalPaid)}</td>
                      <td data-label="Method" className="capitalize">{p.paymentMethod.replace(/_/g, " ")}</td>
                      <td data-label="Status"><StatusBadge value={p.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "inquiries" && (
          <div tabIndex={0} role="region" aria-label="My directory inquiries" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Business</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Reply</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-500">No business inquiries sent yet.</td></tr>
                ) : (
                  inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <th className="font-mono text-xs">{inq.inquiryRef}</th>
                      <td data-label="Business">{inq.listingName || `#${inq.listingId}`}</td>
                      <td data-label="Subject">{inq.subject}</td>
                      <td data-label="Status"><StatusBadge value={inq.status} /></td>
                      <td data-label="Reply" className="text-xs text-gray-600">{inq.adminReply || "Awaiting response"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === "profile" && (
          <form onSubmit={saveProfile} className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200 max-w-xl space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Profile Settings</h2>
            <div>
              <label htmlFor="pf-name" className="form-label">Full Name *</label>
              <input id="pf-name" required className="form-input" value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pf-phone" className="form-label">Phone</label>
              <input id="pf-phone" className="form-input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pf-addr" className="form-label">Address</label>
              <textarea id="pf-addr" rows={3} className="form-input" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} />
            </div>
            <Button type="submit">Save Profile Changes</Button>
          </form>
        )}
      </div>
    </main>
  );
};
