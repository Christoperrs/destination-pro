import React, { useEffect, useState } from "react";
import { apiRequest, formatCurrency, formatDate } from "../../lib/api";
import { Button } from "../../components/Button";
import { ModalDialog } from "../../components/ModalDialog";
import { StatusBadge } from "../../components/StatusBadge";
import type { ServiceRequest, ServiceStatus, UtilityPayment } from "../../types";

export const AdminServicesPage: React.FC = () => {
  const [tab, setTab] = useState<"tickets" | "payments">("tickets");
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [payments, setPayments] = useState<UtilityPayment[]>([]);
  const [selected, setSelected] = useState<ServiceRequest | null>(null);
  const [statusVal, setStatusVal] = useState<ServiceStatus>("in_review");
  const [notesVal, setNotesVal] = useState("");
  const [publishDir, setPublishDir] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ requests: ServiceRequest[] }>("/api/services")
      .then((r) => setRequests(r.requests))
      .catch(() => {});
    apiRequest<{ payments: UtilityPayment[] }>("/api/utility-payments")
      .then((r) => setPayments(r.payments))
      .catch(() => {});
  };

  useEffect(load, []);

  const openManage = (req: ServiceRequest) => {
    setSelected(req);
    setStatusVal(req.status);
    setNotesVal(req.adminNotes || "");
    setPublishDir(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await apiRequest<{ publishedListing?: { name: string } | null }>(
      `/api/services/${selected.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status: statusVal,
          adminNotes: notesVal,
          publishToDirectory: publishDir,
        }),
      }
    );
    setMsg(
      res.publishedListing
        ? `Updated & published "${res.publishedListing.name}" directly to the Village Directory!`
        : "Service ticket updated."
    );
    setSelected(null);
    load();
  };

  const refundPayment = async (id: number) => {
    if (!confirm("Mark this utility payment as refunded?")) return;
    await apiRequest(`/api/utility-payments/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "refunded" }),
    });
    setMsg("Payment marked as refunded.");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Services &amp; Utility Payments</h1>
          <p className="text-sm text-gray-600">Process resident applications, hall bookings, issue reports, and receipts.</p>
        </div>
        <div className="flex gap-2">
          <Button variant={tab === "tickets" ? "primary" : "outline"} size="sm" onClick={() => setTab("tickets")}>
            Service Tickets ({requests.length})
          </Button>
          <Button variant={tab === "payments" ? "primary" : "outline"} size="sm" onClick={() => setTab("payments")}>
            Utility Payments ({payments.length})
          </Button>
        </div>
      </div>

      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      {tab === "tickets" && (
        <div tabIndex={0} role="region" aria-label="Service requests table" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Type</th>
                <th>Subject</th>
                <th>Applicant</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-500">No service requests yet.</td></tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id}>
                    <th className="font-mono text-xs">{r.ticketRef}</th>
                    <td data-label="Type" className="capitalize">{r.serviceType.replace(/_/g, " ")}</td>
                    <td data-label="Subject">
                      <div>{r.subject}</div>
                      {r.bookingDate && <div className="text-xs text-gray-500">{formatDate(r.bookingDate)} ({r.bookingSlot})</div>}
                    </td>
                    <td data-label="Applicant">
                      <div>{r.applicantName}</div>
                      <div className="text-xs text-gray-500">{r.applicantEmail}</div>
                    </td>
                    <td data-label="Priority"><StatusBadge value={r.priority} /></td>
                    <td data-label="Status"><StatusBadge value={r.status} /></td>
                    <td data-label="Action">
                      <Button size="sm" variant="outline" onClick={() => openManage(r)}>Manage</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "payments" && (
        <div tabIndex={0} role="region" aria-label="Utility payments table" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Account</th>
                <th>Payer</th>
                <th>Utility / Period</th>
                <th>Total</th>
                <th>Method</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-500">No payments yet.</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <th className="font-mono text-xs">{p.receiptRef}</th>
                    <td data-label="Account" className="font-mono text-xs">{p.accountNumber}</td>
                    <td data-label="Payer">{p.payerName}</td>
                    <td data-label="Utility / Period" className="capitalize">{p.utilityType.replace(/_/g, " ")} · {p.billingPeriod}</td>
                    <td data-label="Total">{formatCurrency(p.totalPaid)}</td>
                    <td data-label="Method" className="capitalize">{p.paymentMethod.replace(/_/g, " ")}</td>
                    <td data-label="Status"><StatusBadge value={p.status} /></td>
                    <td data-label="Action">
                      {p.status === "paid" && (
                        <Button size="sm" variant="outline" onClick={() => refundPayment(p.id)}>Refund</Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog open={Boolean(selected)} onClose={() => setSelected(null)} title={`Ticket: ${selected?.ticketRef || ""}`}>
        {selected && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg text-sm space-y-1">
              <p><strong>Subject:</strong> {selected.subject}</p>
              <p><strong>Applicant:</strong> {selected.applicantName} ({selected.applicantEmail})</p>
              <p className="capitalize"><strong>Service:</strong> {selected.serviceType.replace(/_/g, " ")}</p>
              {Object.keys(selected.details || {}).length > 0 && (
                <pre className="text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto mt-2">
                  {JSON.stringify(selected.details, null, 2)}
                </pre>
              )}
            </div>
            <div>
              <label htmlFor="sv-st" className="form-label">Update Status</label>
              <select id="sv-st" className="form-input" value={statusVal} onChange={(e) => setStatusVal(e.target.value as ServiceStatus)}>
                {["submitted", "in_review", "approved", "in_progress", "completed", "rejected", "cancelled"].map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sv-notes" className="form-label">Official Admin Notes / Response</label>
              <textarea id="sv-notes" rows={3} className="form-input" value={notesVal} onChange={(e) => setNotesVal(e.target.value)} />
            </div>
            {selected.serviceType === "business_registration" && (statusVal === "approved" || statusVal === "completed") && (
              <label className="flex items-center gap-2 p-3 rounded-lg bg-primary-50 border border-primary-200 text-sm cursor-pointer">
                <input type="checkbox" checked={publishDir} onChange={(e) => setPublishDir(e.target.checked)} />
                <span>Also publish this business automatically to the public Village Directory</span>
              </label>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
              <Button type="submit">Save Update</Button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};
