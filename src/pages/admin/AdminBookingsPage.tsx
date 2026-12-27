import React, { useEffect, useState } from "react";
import { apiRequest, formatCurrency, formatDate } from "../../lib/api";
import { Button } from "../../components/Button";
import { StatusBadge } from "../../components/StatusBadge";
import type { TourBooking } from "../../types";

export const AdminBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<TourBooking[]>([]);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ bookings: TourBooking[] }>("/api/tour-bookings")
      .then((r) => setBookings(r.bookings))
      .catch(() => {});
  };

  useEffect(load, []);

  const update = async (id: number, payload: { status?: string; paymentStatus?: string }) => {
    await apiRequest(`/api/tour-bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setMsg("Booking updated.");
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Tour Bookings</h1>
        <p className="text-sm text-gray-600">Confirm visits, mark completions, or update payment statuses.</p>
      </div>
      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <div tabIndex={0} role="region" aria-label="Tour bookings management" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Ref</th>
              <th>Attraction</th>
              <th>Visitor</th>
              <th>Date / Slot</th>
              <th>Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-500">No bookings yet.</td></tr>
            ) : (
              bookings.map((b) => (
                <tr key={b.id}>
                  <th className="font-mono text-xs">{b.bookingRef}</th>
                  <td data-label="Attraction">{b.attractionName}</td>
                  <td data-label="Visitor">
                    <div>{b.visitorName}</div>
                    <div className="text-xs text-gray-500">{b.visitorEmail}</div>
                  </td>
                  <td data-label="Date / Slot">{formatDate(b.visitDate)} · {b.timeSlot} ({b.visitorsCount} pax)</td>
                  <td data-label="Total">{b.totalAmount === 0 ? "Free" : formatCurrency(b.totalAmount)}</td>
                  <td data-label="Status">
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge value={b.status} />
                      <StatusBadge value={b.paymentStatus} />
                    </div>
                  </td>
                  <td data-label="Actions">
                    <div className="flex flex-wrap gap-1.5">
                      {b.status === "pending" && (
                        <Button size="sm" onClick={() => update(b.id, { status: "confirmed", paymentStatus: "paid" })}>
                          Confirm
                        </Button>
                      )}
                      {b.status === "confirmed" && (
                        <Button size="sm" variant="secondary" onClick={() => update(b.id, { status: "completed" })}>
                          Complete
                        </Button>
                      )}
                      {b.status !== "cancelled" && b.status !== "completed" && (
                        <Button size="sm" variant="outline" onClick={() => update(b.id, { status: "cancelled" })}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
