import React, { useEffect, useState } from "react";
import { Check, Star, Trash2 } from "lucide-react";
import { apiRequest, formatDate } from "../../lib/api";
import { Button } from "../../components/Button";
import { ModalDialog } from "../../components/ModalDialog";
import { StatusBadge } from "../../components/StatusBadge";
import type { DirectoryInquiry, GalleryPhoto, NewsletterSubscriber, Review } from "../../types";

export const AdminCommunityPage: React.FC = () => {
  const [tab, setTab] = useState<"reviews" | "gallery" | "inquiries" | "newsletter">("reviews");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [inquiries, setInquiries] = useState<DirectoryInquiry[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [replyTarget, setReplyTarget] = useState<DirectoryInquiry | null>(null);
  const [replyText, setReplyText] = useState("");
  const [msg, setMsg] = useState("");

  const loadAll = () => {
    apiRequest<{ reviews: Review[] }>("/api/reviews?all=true").then((r) => setReviews(r.reviews)).catch(() => {});
    apiRequest<{ photos: GalleryPhoto[] }>("/api/gallery?all=true").then((r) => setPhotos(r.photos)).catch(() => {});
    apiRequest<{ inquiries: DirectoryInquiry[] }>("/api/directory-inquiries").then((r) => setInquiries(r.inquiries)).catch(() => {});
    apiRequest<{ subscribers: NewsletterSubscriber[] }>("/api/newsletter").then((r) => setSubscribers(r.subscribers)).catch(() => {});
  };

  useEffect(loadAll, []);

  const updateReview = async (id: number, patch: { isApproved?: boolean; isFeaturedTestimonial?: boolean }) => {
    await apiRequest(`/api/reviews/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    setMsg("Review updated.");
    loadAll();
  };

  const deleteReview = async (id: number) => {
    await apiRequest(`/api/reviews/${id}`, { method: "DELETE" });
    setMsg("Review removed.");
    loadAll();
  };

  const approvePhoto = async (id: number, isApproved: boolean) => {
    await apiRequest(`/api/gallery/${id}`, { method: "PATCH", body: JSON.stringify({ isApproved }) });
    setMsg("Photo status updated.");
    loadAll();
  };

  const deletePhoto = async (id: number) => {
    await apiRequest(`/api/gallery/${id}`, { method: "DELETE" });
    setMsg("Photo deleted.");
    loadAll();
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    await apiRequest(`/api/directory-inquiries/${replyTarget.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "replied", adminReply: replyText }),
    });
    setMsg("Reply sent and saved.");
    setReplyTarget(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Community &amp; Media Moderation</h1>
        <p className="text-sm text-gray-600">Moderate reviews, gallery photos, business inquiries, and newsletter subscribers.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={tab === "reviews" ? "primary" : "outline"} onClick={() => setTab("reviews")}>Reviews ({reviews.length})</Button>
        <Button size="sm" variant={tab === "gallery" ? "primary" : "outline"} onClick={() => setTab("gallery")}>Gallery Photos ({photos.length})</Button>
        <Button size="sm" variant={tab === "inquiries" ? "primary" : "outline"} onClick={() => setTab("inquiries")}>Inquiries ({inquiries.length})</Button>
        <Button size="sm" variant={tab === "newsletter" ? "primary" : "outline"} onClick={() => setTab("newsletter")}>Newsletter ({subscribers.length})</Button>
      </div>

      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      {tab === "reviews" && (
        <div tabIndex={0} role="region" aria-label="Reviews moderation" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr><th>Author</th><th>Target</th><th>Rating</th><th>Comment</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <th>{r.authorName}</th>
                  <td data-label="Target">{r.attractionName || "Home Story"}</td>
                  <td data-label="Rating">{r.rating} ★</td>
                  <td data-label="Comment" className="max-w-xs text-xs">{r.comment}</td>
                  <td data-label="Status">
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge value={r.isApproved ? "approved" : "pending"} />
                      {r.isFeaturedTestimonial && <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-medium">Featured</span>}
                    </div>
                  </td>
                  <td data-label="Actions">
                    <div className="flex gap-1.5">
                      {!r.isApproved && <Button size="sm" onClick={() => updateReview(r.id, { isApproved: true })}><Check className="w-3.5 h-3.5" /></Button>}
                      <Button size="sm" variant={r.isFeaturedTestimonial ? "secondary" : "outline"} onClick={() => updateReview(r.id, { isFeaturedTestimonial: !r.isFeaturedTestimonial })} title="Feature on Home"><Star className="w-3.5 h-3.5" /></Button>
                      <Button size="sm" variant="danger" onClick={() => deleteReview(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "gallery" && (
        <div tabIndex={0} role="region" aria-label="Gallery moderation" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr><th>Preview</th><th>Title</th><th>Photographer</th><th>Category</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {photos.map((p) => (
                <tr key={p.id}>
                  <th><img src={p.imageUrl} alt={p.title} className="w-16 h-12 object-cover rounded" /></th>
                  <td data-label="Title">{p.title}</td>
                  <td data-label="Photographer">{p.photographerName}</td>
                  <td data-label="Category" className="capitalize">{p.category}</td>
                  <td data-label="Status"><StatusBadge value={p.isApproved ? "approved" : "pending"} /></td>
                  <td data-label="Actions">
                    <div className="flex gap-1.5">
                      {!p.isApproved && <Button size="sm" onClick={() => approvePhoto(p.id, true)}><Check className="w-3.5 h-3.5 mr-1" /> Approve</Button>}
                      <Button size="sm" variant="danger" onClick={() => deletePhoto(p.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "inquiries" && (
        <div tabIndex={0} role="region" aria-label="Business inquiries" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr><th>Ref</th><th>Business</th><th>Sender</th><th>Subject</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {inquiries.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-500">No inquiries yet.</td></tr>
              ) : (
                inquiries.map((i) => (
                  <tr key={i.id}>
                    <th className="font-mono text-xs">{i.inquiryRef}</th>
                    <td data-label="Business">{i.listingName}</td>
                    <td data-label="Sender">{i.senderName} ({i.senderEmail})</td>
                    <td data-label="Subject">{i.subject}</td>
                    <td data-label="Status"><StatusBadge value={i.status} /></td>
                    <td data-label="Action">
                      <Button size="sm" variant="outline" onClick={() => { setReplyTarget(i); setReplyText(i.adminReply || ""); }}>Reply</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "newsletter" && (
        <div tabIndex={0} role="region" aria-label="Newsletter subscribers" className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr><th>Email</th><th>Name</th><th>Status</th><th>Subscribed</th></tr>
            </thead>
            <tbody>
              {subscribers.map((s) => (
                <tr key={s.id}>
                  <th>{s.email}</th>
                  <td data-label="Name">{s.name || "—"}</td>
                  <td data-label="Status"><StatusBadge value={s.status} /></td>
                  <td data-label="Subscribed">{formatDate(s.subscribedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog open={Boolean(replyTarget)} onClose={() => setReplyTarget(null)} title={`Reply to ${replyTarget?.senderName || ""}`}>
        {replyTarget && (
          <form onSubmit={sendReply} className="space-y-4">
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p className="font-semibold">{replyTarget.subject}</p>
              <p className="text-gray-700 mt-1">{replyTarget.message}</p>
            </div>
            <div>
              <label htmlFor="inq-reply" className="form-label">Official Response *</label>
              <textarea id="inq-reply" rows={4} required className="form-input" value={replyText} onChange={(e) => setReplyText(e.target.value)} />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setReplyTarget(null)}>Cancel</Button>
              <Button type="submit">Send Reply</Button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};
