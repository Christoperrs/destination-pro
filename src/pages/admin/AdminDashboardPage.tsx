import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Compass,
  DollarSign,
  FileText,
  Image as ImageIcon,
  Mail,
  MapPin,
  Store,
  Users,
} from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../../lib/api";
import { StatusBadge } from "../../components/StatusBadge";
import type { AdminStats } from "../../types";

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ stats: AdminStats }>("/api/admin/stats")
      .then((res) => setStats(res.stats))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load stats."));
  }, []);

  if (error) {
    return <p className="text-red-700 bg-red-50 p-4 rounded-lg">{error}</p>;
  }
  if (!stats) {
    return <div className="py-12 text-center text-gray-500">Loading dashboard metrics…</div>;
  }

  const cards = [
    { label: "Total Revenue", value: formatCurrency(stats.totalRevenue), sub: `Tours ${formatCurrency(stats.tourRevenue)} · Utilities ${formatCurrency(stats.utilityRevenue)}`, icon: DollarSign, color: "bg-emerald-50 text-emerald-700" },
    { label: "Open Service Tickets", value: stats.openServices, sub: `Hall rev: ${formatCurrency(stats.hallRevenue)}`, icon: FileText, color: "bg-amber-50 text-amber-700", to: "/admin/services" },
    { label: "Tour Bookings", value: stats.totalTourBookings, sub: `${stats.totalAttractions} active attractions`, icon: Compass, color: "bg-primary-50 text-primary-700", to: "/admin/bookings" },
    { label: "Event RSVPs", value: stats.totalEventRsvps, sub: `${stats.totalEvents} active events`, icon: Calendar, color: "bg-sky-50 text-sky-700", to: "/admin/events" },
    { label: "Pending Directory", value: stats.pendingDirectory, sub: `${stats.totalDirectory} published listings`, icon: Store, color: "bg-purple-50 text-purple-700", to: "/admin/directory" },
    { label: "Pending Photos / Reviews", value: stats.pendingPhotos + stats.pendingReviews, sub: `${stats.openInquiries} new inquiries`, icon: ImageIcon, color: "bg-rose-50 text-rose-700", to: "/admin/community" },
    { label: "Registered Users", value: stats.totalUsers, sub: `${stats.newsletterCount} newsletter active`, icon: Users, color: "bg-indigo-50 text-indigo-700", to: "/admin/users" },
    { label: "Active Alerts & News", value: "Live", sub: "Manage emergency banners", icon: MapPin, color: "bg-red-50 text-red-700", to: "/admin/news" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Village Overview</h1>
        <p className="text-sm text-gray-600">Live operational telemetry from Emerald Valley PostgreSQL database.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          const body = (
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 hover:shadow-md transition-shadow h-full">
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{c.label}</span>
                <div className={`p-2 rounded-lg ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{c.value}</p>
              <p className="text-xs text-gray-500 mt-1">{c.sub}</p>
            </div>
          );
          return c.to ? (
            <Link key={c.label} to={c.to}>{body}</Link>
          ) : (
            <div key={c.label}>{body}</div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Recent Tour Bookings</h2>
            <Link to="/admin/bookings" className="text-xs text-primary-600 font-medium hover:underline">Manage All →</Link>
          </div>
          <div tabIndex={0} role="region" aria-label="Recent tour bookings" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Attraction</th>
                  <th>Visitor</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentBookings.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-6 text-gray-500">No bookings yet.</td></tr>
                ) : (
                  stats.recentBookings.map((b) => (
                    <tr key={b.id}>
                      <th className="font-mono text-xs">{b.bookingRef}</th>
                      <td data-label="Attraction">{b.attractionName}</td>
                      <td data-label="Visitor">{b.visitorName}</td>
                      <td data-label="Date">{formatDate(b.visitDate)}</td>
                      <td data-label="Status"><StatusBadge value={b.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Recent Service Tickets</h2>
            <Link to="/admin/services" className="text-xs text-primary-600 font-medium hover:underline">Manage All →</Link>
          </div>
          <div tabIndex={0} role="region" aria-label="Recent service tickets" className="table-wrapper">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Type</th>
                  <th>Applicant</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentServices.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-6 text-gray-500">No requests yet.</td></tr>
                ) : (
                  stats.recentServices.map((s) => (
                    <tr key={s.id}>
                      <th className="font-mono text-xs">{s.ticketRef}</th>
                      <td data-label="Type" className="capitalize">{s.serviceType.replace(/_/g, " ")}</td>
                      <td data-label="Applicant">{s.applicantName}</td>
                      <td data-label="Status"><StatusBadge value={s.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary-600" /> Recent Utility Payments
          </h2>
          <Link to="/admin/services" className="text-xs text-primary-600 font-medium hover:underline">View Payments →</Link>
        </div>
        <div tabIndex={0} role="region" aria-label="Recent utility payments" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Account</th>
                <th>Payer</th>
                <th>Utility</th>
                <th>Period</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentPayments.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-6 text-gray-500">No utility payments yet.</td></tr>
              ) : (
                stats.recentPayments.map((p) => (
                  <tr key={p.id}>
                    <th className="font-mono text-xs">{p.receiptRef}</th>
                    <td data-label="Account" className="font-mono text-xs">{p.accountNumber}</td>
                    <td data-label="Payer">{p.payerName}</td>
                    <td data-label="Utility" className="capitalize">{p.utilityType.replace(/_/g, " ")}</td>
                    <td data-label="Period">{p.billingPeriod}</td>
                    <td data-label="Total">{formatCurrency(p.totalPaid)}</td>
                    <td data-label="Status"><StatusBadge value={p.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
