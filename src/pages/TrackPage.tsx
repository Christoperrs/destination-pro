import React, { useState } from "react";
import { CheckCircle2, Printer, Search } from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../lib/api";
import { Button } from "../components/Button";
import { Section } from "../components/UI";
import { StatusBadge } from "../components/StatusBadge";
import type { TrackResult } from "../types";

export const TrackPage: React.FC = () => {
  const [refCode, setRefCode] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setResult(null);
    try {
      const res = await apiRequest<{ result: TrackResult }>(
        `/api/track?ref=${encodeURIComponent(refCode.trim())}&email=${encodeURIComponent(email.trim())}`
      );
      setResult(res.result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not find matching record.");
    } finally {
      setLoading(false);
    }
  };

  const tryDemo = (r: string) => {
    setRefCode(r);
    setEmail("visitor@emeraldvalley.com");
  };

  return (
    <main>
      <section className="pt-32 pb-16 bg-gradient-to-br from-secondary-800 to-primary-800 text-white">
        <div className="container-custom">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Track Your Request or Ticket</h1>
            <p className="text-lg text-gray-200">
              Check real-time status for Tour Bookings, Event RSVPs, Service Applications, Issue Reports, Utility Receipts, and Directory Inquiries.
            </p>
          </div>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="max-w-2xl mx-auto space-y-6">
          <form onSubmit={handleTrack} className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200 space-y-4">
            <div>
              <label htmlFor="trk-ref" className="form-label">Reference Code *</label>
              <input
                id="trk-ref"
                required
                placeholder="e.g., EV-TOUR-2026-DEMO01"
                className="form-input font-mono uppercase"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="trk-email" className="form-label">Email Address Used *</label>
              <input
                id="trk-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              <Search className="w-4 h-4 mr-2" />
              {loading ? "Searching…" : "Track Status"}
            </Button>

            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-2">Try a seeded sample reference:</p>
              <div className="flex flex-wrap gap-2">
                {[
                  "EV-TOUR-2026-DEMO01",
                  "EV-EVT-2026-DEMO01",
                  "EV-SRV-2026-DEMO01",
                  "EV-PAY-2026-DEMO01",
                ].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => tryDemo(code)}
                    className="text-xs font-mono px-2.5 py-1 rounded bg-gray-100 hover:bg-primary-50 text-gray-700 hover:text-primary-800 border border-gray-200"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {errorMsg && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
              {errorMsg}
            </div>
          )}

          {result && (
            <div className="bg-white rounded-xl p-6 sm:p-8 shadow-md border border-primary-200 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-7 h-7 text-primary-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-xs text-primary-700 font-semibold">{result.reference}</p>
                    <h2 className="text-2xl font-bold text-gray-900">{result.title}</h2>
                    <p className="text-sm text-gray-600 mt-1">{result.subtitle}</p>
                  </div>
                </div>
                <StatusBadge value={result.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg text-sm">
                <div>
                  <span className="block text-xs text-gray-500">Applicant / Guest</span>
                  <span className="font-medium text-gray-900">{result.applicantName}</span>
                </div>
                {result.date && (
                  <div>
                    <span className="block text-xs text-gray-500">Scheduled / Paid Date</span>
                    <span className="font-medium text-gray-900">{formatDate(result.date)}</span>
                  </div>
                )}
                {result.amount !== undefined && (
                  <div>
                    <span className="block text-xs text-gray-500">Amount</span>
                    <span className="font-medium text-gray-900">
                      {result.amount === 0 ? "Free" : formatCurrency(result.amount)}
                      {result.paymentStatus ? ` (${result.paymentStatus})` : ""}
                    </span>
                  </div>
                )}
                <div>
                  <span className="block text-xs text-gray-500">Submitted On</span>
                  <span className="font-medium text-gray-900">{formatDate(result.createdAt)}</span>
                </div>
              </div>

              {result.notes && (
                <div className="p-4 rounded-lg bg-primary-50 border border-primary-100 text-sm">
                  <span className="block text-xs font-semibold text-primary-800 uppercase tracking-wide mb-1">
                    Notes / Official Response
                  </span>
                  <p className="text-gray-800">{result.notes}</p>
                </div>
              )}

              <div className="no-print">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="w-4 h-4 mr-2" /> Print Status Summary
                </Button>
              </div>
            </div>
          )}
        </div>
      </Section>
    </main>
  );
};
