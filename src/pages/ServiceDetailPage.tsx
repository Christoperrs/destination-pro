import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Printer, Search } from "lucide-react";
import { apiRequest, formatCurrency, formatDate, getTodayPlusDays } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { Button } from "../components/Button";
import { Section } from "../components/UI";
import { StatusBadge } from "../components/StatusBadge";
import type { PaymentMethod, ServiceRequest, UtilityPayment, UtilityType } from "../types";

const SERVICE_META: Record<string, { title: string; subtitle: string }> = {
  "utility-payments": {
    title: "Utility Bill Payments",
    subtitle: "Look up your electricity, water, sanitation, or village levy bill and pay securely online.",
  },
  "id-application": {
    title: "Village ID Application",
    subtitle: "Apply for a new resident ID card, renewal, or replacement (processing fee: $10).",
  },
  "business-registration": {
    title: "Business Registration",
    subtitle: "Register a local business or renew an existing permit (application fee: $35).",
  },
  "hall-booking": {
    title: "Community Hall Booking",
    subtitle: "Real-time availability check prevents double-booking of the Emerald Valley Community Hall.",
  },
  "report-issue": {
    title: "Report an Issue",
    subtitle: "Notify the Village Office about infrastructure repairs, safety hazards, or sanitation concerns.",
  },
  "tourist-info": {
    title: "Tourist Information Request",
    subtitle: "Tell us your travel dates and interests for a personalized itinerary from our tourism desk.",
  },
};

export const ServiceDetailPage: React.FC = () => {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const { settings } = useSettings();
  const meta = SERVICE_META[slug];

  // Shared applicant fields
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Utility state
  const [accountNumber, setAccountNumber] = useState("EV-WTR-1042");
  const [utilityType, setUtilityType] = useState<UtilityType>("electricity");
  const [billingPeriod, setBillingPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qris");
  const [billPreview, setBillPreview] = useState<{
    amount: number;
    adminFee: number;
    totalDue: number;
    alreadyPaid: boolean;
    paidReceiptRef: string | null;
  } | null>(null);
  const [utilityReceipt, setUtilityReceipt] = useState<UtilityPayment | null>(null);

  // Service ticket state
  const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);

  // ID Application
  const [idType, setIdType] = useState("new");
  const [birthDate, setBirthDate] = useState("");
  const [homeAddress, setHomeAddress] = useState(user?.address || "");
  const [idReason, setIdReason] = useState("");

  // Business Registration
  const [bizName, setBizName] = useState("");
  const [bizCategory, setBizCategory] = useState("business");
  const [bizAddress, setBizAddress] = useState("");
  const [bizProducts, setBizProducts] = useState("");
  const [bizDescription, setBizDescription] = useState("");

  // Hall Booking
  const [hallDate, setHallDate] = useState(getTodayPlusDays(7));
  const [hallSlot, setHallSlot] = useState<"morning" | "afternoon" | "full_day">("morning");
  const [hallAvailability, setHallAvailability] = useState<{
    morning: boolean;
    afternoon: boolean;
    full_day: boolean;
  } | null>(null);
  const [hallEventTitle, setHallEventTitle] = useState("");
  const [hallGuests, setHallGuests] = useState(40);
  const [hallEquipment, setHallEquipment] = useState("");
  const [hallPayNow, setHallPayNow] = useState(true);

  // Report Issue
  const [issueCategory, setIssueCategory] = useState("Roads & Bridges");
  const [issuePriority, setIssuePriority] = useState("normal");
  const [issueLocation, setIssueLocation] = useState("");
  const [issueDesc, setIssueDesc] = useState("");

  // Tourist Info
  const [travelDates, setTravelDates] = useState("");
  const [groupSize, setGroupSize] = useState(2);
  const [interests, setInterests] = useState("Waterfalls, Heritage, Food");
  const [touristNotes, setTouristNotes] = useState("");

  useEffect(() => {
    if (user) {
      setName((v) => v || user.fullName);
      setEmail((v) => v || user.email);
      setPhone((v) => v || user.phone || "");
      setHomeAddress((v) => v || user.address || "");
    }
  }, [user]);

  useEffect(() => {
    if (slug === "hall-booking" && hallDate) {
      apiRequest<{ available: { morning: boolean; afternoon: boolean; full_day: boolean } }>(
        `/api/services?checkHallDate=${encodeURIComponent(hallDate)}`
      )
        .then((res) => setHallAvailability(res.available))
        .catch(() => setHallAvailability(null));
    }
  }, [slug, hallDate, createdRequest]);

  if (!meta) {
    return (
      <div className="pt-32 pb-20 container-custom text-center">
        <h1 className="text-3xl font-bold mb-4">Service Not Found</h1>
        <Link to="/services"><Button>Back to Services</Button></Link>
      </div>
    );
  }

  const handleLookupBill = async () => {
    setErrorMsg("");
    setBillPreview(null);
    try {
      const res = await apiRequest<{
        amount: number;
        adminFee: number;
        totalDue: number;
        alreadyPaid: boolean;
        paidReceiptRef: string | null;
      }>(
        `/api/utility-payments?lookupAccount=${encodeURIComponent(accountNumber)}&utilityType=${utilityType}&billingPeriod=${billingPeriod}`
      );
      setBillPreview(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not look up bill.");
    }
  };

  const handleUtilityPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await apiRequest<{ payment: UtilityPayment }>("/api/utility-payments", {
        method: "POST",
        body: JSON.stringify({
          accountNumber,
          payerName: name,
          payerEmail: email,
          payerPhone: phone,
          utilityType,
          billingPeriod,
          amount: billPreview?.amount,
          paymentMethod,
        }),
      });
      setUtilityReceipt(res.payment);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      let payload: Record<string, unknown> = {
        serviceType: slug.replace(/-/g, "_"),
        applicantName: name,
        applicantEmail: email,
        applicantPhone: phone,
        website,
      };

      if (slug === "id-application") {
        payload = {
          ...payload,
          subject: `Resident ID (${idType}) - ${name}`,
          details: { applicationType: idType, birthDate, homeAddress, reason: idReason },
        };
      } else if (slug === "business-registration") {
        payload = {
          ...payload,
          subject: bizName,
          details: {
            businessName: bizName,
            directoryCategory: bizCategory,
            businessAddress: bizAddress,
            products: bizProducts,
            description: bizDescription,
          },
        };
      } else if (slug === "hall-booking") {
        payload = {
          ...payload,
          subject: hallEventTitle,
          bookingDate: hallDate,
          bookingSlot: hallSlot,
          payNow: hallPayNow,
          details: { expectedGuests: hallGuests, equipment: hallEquipment },
        };
      } else if (slug === "report-issue") {
        payload = {
          ...payload,
          subject: `${issueCategory}: ${issueLocation}`,
          priority: issuePriority,
          details: { category: issueCategory, location: issueLocation, description: issueDesc },
        };
      } else if (slug === "tourist-info") {
        payload = {
          ...payload,
          subject: `Trip Inquiry (${groupSize} guests)`,
          details: { travelDates, groupSize, interests, notes: touristNotes },
        };
      }

      const res = await apiRequest<{ request: ServiceRequest }>("/api/services", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCreatedRequest(res.request);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const hallRate =
    hallSlot === "morning"
      ? Number(settings.hall_rate_morning || 75)
      : hallSlot === "afternoon"
      ? Number(settings.hall_rate_afternoon || 90)
      : Number(settings.hall_rate_full_day || 150);

  return (
    <main>
      <section className="pt-32 pb-16 bg-gradient-to-br from-primary-800 via-primary-700 to-secondary-800 text-white">
        <div className="container-custom">
          <Link to="/services" className="inline-flex items-center text-sm text-primary-100 hover:text-white mb-4">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> All Village Services
          </Link>
          <h1 className="text-3xl sm:text-5xl font-bold mb-3">{meta.title}</h1>
          <p className="text-lg text-primary-100 max-w-2xl">{meta.subtitle}</p>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="max-w-3xl mx-auto">
          {/* UTILITY PAYMENTS RECEIPT */}
          {slug === "utility-payments" && utilityReceipt && (
            <div className="bg-white rounded-xl p-8 shadow-md border border-primary-200 space-y-5">
              <div className="flex items-center gap-3 text-primary-700">
                <CheckCircle2 className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">Payment Receipt Issued</h2>
                  <p className="text-sm text-gray-600">Your utility payment has been recorded.</p>
                </div>
              </div>
              <div className="bg-primary-50 rounded-lg p-5 space-y-2.5 text-sm border border-primary-100">
                <div className="flex justify-between"><span>Receipt Reference</span><strong className="font-mono text-primary-900">{utilityReceipt.receiptRef}</strong></div>
                <div className="flex justify-between"><span>Account Number</span><strong>{utilityReceipt.accountNumber}</strong></div>
                <div className="flex justify-between"><span>Utility Type</span><strong className="capitalize">{utilityReceipt.utilityType.replace(/_/g, " ")}</strong></div>
                <div className="flex justify-between"><span>Billing Period</span><strong>{utilityReceipt.billingPeriod}</strong></div>
                <div className="flex justify-between"><span>Method</span><strong className="capitalize">{utilityReceipt.paymentMethod.replace(/_/g, " ")}</strong></div>
                <div className="flex justify-between"><span>Status</span><StatusBadge value={utilityReceipt.status} /></div>
                <div className="flex justify-between"><span>Bill Amount</span><span>{formatCurrency(utilityReceipt.amount)}</span></div>
                <div className="flex justify-between"><span>Admin Fee</span><span>{formatCurrency(utilityReceipt.adminFee)}</span></div>
                <div className="flex justify-between pt-2 border-t border-primary-200 text-base font-bold"><span>Total Paid</span><span>{formatCurrency(utilityReceipt.totalPaid)}</span></div>
              </div>
              <div className="flex flex-wrap gap-3 no-print">
                <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Print Receipt</Button>
                <Link to="/track"><Button variant="secondary">Track Receipt</Button></Link>
                <Button onClick={() => { setUtilityReceipt(null); setBillPreview(null); }}>Pay Another Bill</Button>
              </div>
            </div>
          )}

          {/* UTILITY PAYMENTS FORM */}
          {slug === "utility-payments" && !utilityReceipt && (
            <form onSubmit={handleUtilityPay} className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ut-acct" className="form-label">Account / Meter No. *</label>
                  <input id="ut-acct" required className="form-input font-mono" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="ut-type" className="form-label">Utility Type *</label>
                  <select id="ut-type" className="form-input" value={utilityType} onChange={(e) => setUtilityType(e.target.value as UtilityType)}>
                    <option value="electricity">Electricity</option>
                    <option value="water">Water</option>
                    <option value="sanitation">Sanitation</option>
                    <option value="village_levy">Village Levy</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ut-period" className="form-label">Billing Period *</label>
                  <input id="ut-period" type="month" required className="form-input" value={billingPeriod} onChange={(e) => setBillingPeriod(e.target.value)} />
                </div>
              </div>

              <Button type="button" variant="secondary" onClick={handleLookupBill}>
                <Search className="w-4 h-4 mr-2" /> Look Up Bill Amount
              </Button>

              {billPreview && (
                <div className={`p-4 rounded-lg border text-sm ${billPreview.alreadyPaid ? "bg-amber-50 border-amber-200" : "bg-primary-50 border-primary-200"}`}>
                  {billPreview.alreadyPaid ? (
                    <p className="font-medium text-amber-800">
                      This period is already marked paid under receipt <span className="font-mono">{billPreview.paidReceiptRef}</span>. You may still submit an additional payment below if needed.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between"><span>Estimated Bill:</span><strong>{formatCurrency(billPreview.amount)}</strong></div>
                      <div className="flex justify-between"><span>Admin Fee:</span><strong>{formatCurrency(billPreview.adminFee)}</strong></div>
                      <div className="flex justify-between text-base font-bold pt-1 border-t border-primary-200"><span>Total Due:</span><span>{formatCurrency(billPreview.totalDue)}</span></div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                <div>
                  <label htmlFor="ut-name" className="form-label">Payer Name *</label>
                  <input id="ut-name" required className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="ut-email" className="form-label">Receipt Email *</label>
                  <input id="ut-email" type="email" required className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ut-phone" className="form-label">Phone (optional)</label>
                  <input id="ut-phone" type="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>

              <fieldset>
                <legend className="form-label">Payment Method *</legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
                  {([
                    { v: "qris", l: "QRIS" },
                    { v: "bank_transfer", l: "Bank Transfer" },
                    { v: "credit_card", l: "Credit Card" },
                    { v: "e_wallet", l: "E-Wallet" },
                  ] as const).map((m) => (
                    <label key={m.v} className={`p-3 rounded-lg border cursor-pointer text-center ${paymentMethod === m.v ? "border-primary-600 bg-primary-50 font-semibold" : "border-gray-200"}`}>
                      <input type="radio" name="utMethod" className="visually-hidden" checked={paymentMethod === m.v} onChange={() => setPaymentMethod(m.v)} />
                      {m.l}
                    </label>
                  ))}
                </div>
              </fieldset>

              {errorMsg && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{errorMsg}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Processing…" : billPreview ? `Pay ${formatCurrency(billPreview.totalDue)} Now` : "Submit Payment"}
              </Button>
            </form>
          )}

          {/* SERVICE REQUEST TICKET CONFIRMATION */}
          {slug !== "utility-payments" && createdRequest && (
            <div className="bg-white rounded-xl p-8 shadow-md border border-primary-200 space-y-5">
              <div className="flex items-center gap-3 text-primary-700">
                <CheckCircle2 className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">Request Submitted!</h2>
                  <p className="text-sm text-gray-600">Save your ticket reference to track progress anytime.</p>
                </div>
              </div>
              <div className="bg-primary-50 rounded-lg p-5 space-y-2.5 text-sm border border-primary-100">
                <div className="flex justify-between"><span>Ticket Reference</span><strong className="font-mono text-primary-900">{createdRequest.ticketRef}</strong></div>
                <div className="flex justify-between"><span>Subject</span><strong>{createdRequest.subject}</strong></div>
                {createdRequest.bookingDate && (
                  <div className="flex justify-between"><span>Date &amp; Slot</span><strong>{formatDate(createdRequest.bookingDate)} ({createdRequest.bookingSlot?.replace("_", " ")})</strong></div>
                )}
                <div className="flex justify-between"><span>Status</span><StatusBadge value={createdRequest.status} /></div>
                {createdRequest.feeAmount > 0 && (
                  <div className="flex justify-between"><span>Fee</span><strong>{formatCurrency(createdRequest.feeAmount)} ({createdRequest.paymentStatus})</strong></div>
                )}
              </div>
              <div className="flex flex-wrap gap-3 no-print">
                <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Print Confirmation</Button>
                <Link to="/track"><Button variant="secondary">Track Request Status</Button></Link>
                <Button onClick={() => setCreatedRequest(null)}>Submit Another Request</Button>
              </div>
            </div>
          )}

          {/* SERVICE REQUEST FORMS */}
          {slug !== "utility-payments" && !createdRequest && (
            <form onSubmit={handleServiceSubmit} className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200 space-y-5">
              <div className="visually-hidden" aria-hidden="true">
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sv-name" className="form-label">Applicant Full Name *</label>
                  <input id="sv-name" required autoComplete="name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="sv-email" className="form-label">Email Address *</label>
                  <input id="sv-email" type="email" required autoComplete="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sv-phone" className="form-label">Phone Number</label>
                  <input id="sv-phone" type="tel" autoComplete="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>

              {slug === "id-application" && (
                <>
                  <fieldset>
                    <legend className="form-label">Application Type *</legend>
                    <div className="flex flex-wrap gap-4 text-sm">
                      {[
                        { v: "new", l: "New Resident ID" },
                        { v: "renewal", l: "Renewal" },
                        { v: "replacement", l: "Lost / Damaged Replacement" },
                      ].map((t) => (
                        <label key={t.v} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name="idType" checked={idType === t.v} onChange={() => setIdType(t.v)} />
                          {t.l}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="id-dob" className="form-label">Date of Birth *</label>
                      <input id="id-dob" type="date" required className="form-input" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="id-addr" className="form-label">Village Residential Address *</label>
                      <input id="id-addr" required className="form-input" value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="id-reason" className="form-label">Additional Details</label>
                    <textarea id="id-reason" rows={3} className="form-input" value={idReason} onChange={(e) => setIdReason(e.target.value)} />
                  </div>
                </>
              )}

              {slug === "business-registration" && (
                <>
                  <div>
                    <label htmlFor="bz-name" className="form-label">Business Name *</label>
                    <input id="bz-name" required className="form-input" value={bizName} onChange={(e) => setBizName(e.target.value)} />
                  </div>
                  <fieldset>
                    <legend className="form-label">Business Category *</legend>
                    <div className="flex flex-wrap gap-4 text-sm">
                      {["business", "farm", "artisan"].map((c) => (
                        <label key={c} className="inline-flex items-center gap-1.5 capitalize cursor-pointer">
                          <input type="radio" name="bzCat" checked={bizCategory === c} onChange={() => setBizCategory(c)} />
                          {c}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div>
                    <label htmlFor="bz-addr" className="form-label">Business Address *</label>
                    <input id="bz-addr" required className="form-input" value={bizAddress} onChange={(e) => setBizAddress(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="bz-prod" className="form-label">Products / Services (comma-separated)</label>
                    <input id="bz-prod" className="form-input" placeholder="Organic tea, woven baskets" value={bizProducts} onChange={(e) => setBizProducts(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="bz-desc" className="form-label">Business Description *</label>
                    <textarea id="bz-desc" rows={3} required className="form-input" value={bizDescription} onChange={(e) => setBizDescription(e.target.value)} />
                  </div>
                </>
              )}

              {slug === "hall-booking" && (
                <>
                  <div>
                    <label htmlFor="hl-title" className="form-label">Event / Gathering Title *</label>
                    <input id="hl-title" required className="form-input" placeholder="e.g., Community Photography Exhibition" value={hallEventTitle} onChange={(e) => setHallEventTitle(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="hl-date" className="form-label">Booking Date *</label>
                      <input id="hl-date" type="date" min={getTodayPlusDays(0)} required className="form-input" value={hallDate} onChange={(e) => setHallDate(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="hl-guests" className="form-label">Expected Guests *</label>
                      <input id="hl-guests" type="number" min={5} max={250} required className="form-input" value={hallGuests} onChange={(e) => setHallGuests(Number(e.target.value || 10))} />
                    </div>
                  </div>
                  <fieldset>
                    <legend className="form-label">Select Available Slot *</legend>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      {([
                        { v: "morning", l: "Morning", t: "8 AM - 12 PM", fee: settings.hall_rate_morning || "75" },
                        { v: "afternoon", l: "Afternoon", t: "1 PM - 5 PM", fee: settings.hall_rate_afternoon || "90" },
                        { v: "full_day", l: "Full Day", t: "8 AM - 5 PM", fee: settings.hall_rate_full_day || "150" },
                      ] as const).map((s) => {
                        const isFree = hallAvailability ? hallAvailability[s.v] : true;
                        return (
                          <label
                            key={s.v}
                            className={`p-3 rounded-lg border ${
                              !isFree
                                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                                : hallSlot === s.v
                                ? "border-primary-600 bg-primary-50 cursor-pointer"
                                : "border-gray-200 cursor-pointer hover:border-gray-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name="hallSlot"
                              disabled={!isFree}
                              checked={hallSlot === s.v}
                              onChange={() => setHallSlot(s.v)}
                              className="mr-1.5"
                            />
                            <span className="font-semibold">{s.l}</span>
                            <span className="block text-xs pl-5">{s.t}</span>
                            <span className="block text-xs font-medium pl-5 mt-0.5">
                              {isFree ? formatCurrency(Number(s.fee)) : "Booked"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <div>
                    <label htmlFor="hl-eq" className="form-label">Equipment Needed</label>
                    <input id="hl-eq" className="form-input" placeholder="Tables, chairs, microphone, projector" value={hallEquipment} onChange={(e) => setHallEquipment(e.target.value)} />
                  </div>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={hallPayNow} onChange={(e) => setHallPayNow(e.target.checked)} />
                    <span>Pay rental fee now ({formatCurrency(hallRate)}) for immediate approval</span>
                  </label>
                </>
              )}

              {slug === "report-issue" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="is-cat" className="form-label">Issue Category *</label>
                      <select id="is-cat" className="form-input" value={issueCategory} onChange={(e) => setIssueCategory(e.target.value)}>
                        <option>Roads &amp; Bridges</option>
                        <option>Street Lighting</option>
                        <option>Water &amp; Drainage</option>
                        <option>Safety &amp; Security</option>
                        <option>Waste &amp; Sanitation</option>
                        <option>Trail / Park Maintenance</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="is-loc" className="form-label">Exact Location *</label>
                      <input id="is-loc" required className="form-input" placeholder="e.g., Near Colonial Bridge north entrance" value={issueLocation} onChange={(e) => setIssueLocation(e.target.value)} />
                    </div>
                  </div>
                  <fieldset>
                    <legend className="form-label">Priority Level</legend>
                    <div className="flex flex-wrap gap-4 text-sm">
                      {["low", "normal", "high", "urgent"].map((p) => (
                        <label key={p} className="inline-flex items-center gap-1.5 capitalize cursor-pointer">
                          <input type="radio" name="issuePriority" checked={issuePriority === p} onChange={() => setIssuePriority(p)} />
                          {p}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div>
                    <label htmlFor="is-desc" className="form-label">Issue Description *</label>
                    <textarea id="is-desc" rows={4} required className="form-input" value={issueDesc} onChange={(e) => setIssueDesc(e.target.value)} />
                  </div>
                </>
              )}

              {slug === "tourist-info" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ti-dates" className="form-label">Planned Travel Dates</label>
                      <input id="ti-dates" className="form-input" placeholder="e.g., May 10 - May 14" value={travelDates} onChange={(e) => setTravelDates(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="ti-size" className="form-label">Group Size</label>
                      <input id="ti-size" type="number" min={1} max={100} className="form-input" value={groupSize} onChange={(e) => setGroupSize(Number(e.target.value || 1))} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ti-int" className="form-label">Interests</label>
                    <input id="ti-int" className="form-input" value={interests} onChange={(e) => setInterests(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="ti-notes" className="form-label">Questions or Special Requests *</label>
                    <textarea id="ti-notes" rows={4} required className="form-input" value={touristNotes} onChange={(e) => setTouristNotes(e.target.value)} />
                  </div>
                </>
              )}

              {errorMsg && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{errorMsg}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Request"}
              </Button>
            </form>
          )}
        </div>
      </Section>
    </main>
  );
};
