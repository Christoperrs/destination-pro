import React, { useEffect, useState } from "react";
import { Camera, Heart } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";
import { Section, SectionTitle } from "../components/UI";
import { ModalDialog } from "../components/ModalDialog";
import type { GalleryCategory, GalleryPhoto } from "../types";

const CATEGORIES = [
  { value: "", label: "All Photos" },
  { value: "landscape", label: "Landscape" },
  { value: "culture", label: "Culture" },
  { value: "heritage", label: "Heritage" },
  { value: "community", label: "Community" },
  { value: "wildlife", label: "Wildlife" },
];

export const GalleryPage: React.FC = () => {
  const { user } = useAuth();
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    caption: "",
    imageUrl: "",
    category: "landscape" as GalleryCategory,
    photographerName: user?.fullName || "",
    photographerEmail: user?.email || "",
    website: "",
  });
  const [subMsg, setSubMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params = category ? `?category=${category}` : "";
    apiRequest<{ photos: GalleryPhoto[] }>(`/api/gallery${params}`)
      .then((res) => setPhotos(res.photos))
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [category]);

  const handleLike = async (photo: GalleryPhoto, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await apiRequest<{ photo: GalleryPhoto }>(`/api/gallery/${photo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "like" }),
      });
      setPhotos((prev) => prev.map((p) => (p.id === photo.id ? res.photo : p)));
      if (lightbox?.id === photo.id) setLightbox(res.photo);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSubMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/gallery", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSubMsg({ type: "ok", text: res.message });
      setForm({
        title: "",
        caption: "",
        imageUrl: "",
        category: "landscape",
        photographerName: user?.fullName || "",
        photographerEmail: user?.email || "",
        website: "",
      });
      load();
    } catch (err) {
      setSubMsg({ type: "err", text: err instanceof Error ? err.message : "Failed to submit photo." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/1624438/pexels-photo-1624438.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Photo Gallery</h1>
            <p className="text-xl text-gray-200">
              Visual stories captured by visitors, residents, and local photographers across Emerald Valley.
            </p>
          </div>
          <Button
            variant="accent"
            onClick={() => {
              setSubMsg(null);
              setSubmitOpen(true);
            }}
          >
            <Camera className="w-4 h-4 mr-2" /> Submit a Photo
          </Button>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <SectionTitle title="Community Shots" center={false} className="mb-0" />
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value || "all"}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                  category === c.value
                    ? "bg-primary-500 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500">Loading gallery…</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {photos.map((p) => (
              <figure
                key={p.id}
                onClick={() => setLightbox(p)}
                className="group bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200 cursor-pointer hover:shadow-lg transition-shadow"
              >
                <div className="aspect-[4/3] overflow-hidden relative">
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-black/60 text-white text-xs px-2.5 py-0.5 rounded-full capitalize">
                    {p.category}
                  </span>
                </div>
                <figcaption className="p-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{p.title}</p>
                    <p className="text-xs text-gray-500 truncate">By {p.photographerName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleLike(p, e)}
                    aria-label={`Like ${p.title}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-red-600 shrink-0 px-2 py-1 rounded-full bg-gray-50 hover:bg-red-50 transition-colors"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    {p.likesCount}
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </Section>

      {/* Lightbox Modal */}
      <ModalDialog
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.title || ""}
        wide
      >
        {lightbox && (
          <div className="space-y-4">
            <img
              src={lightbox.imageUrl}
              alt={lightbox.title}
              className="w-full max-h-[60vh] object-contain rounded-lg bg-gray-100"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-700">{lightbox.caption}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Photo by {lightbox.photographerName} · <span className="capitalize">{lightbox.category}</span>
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={(e) => handleLike(lightbox, e)}>
                <Heart className="w-4 h-4 mr-1.5" /> Like ({lightbox.likesCount})
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Submit Photo Modal */}
      <ModalDialog open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit a Village Photo">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="visually-hidden" aria-hidden="true">
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} name="website" />
          </div>
          <div>
            <label htmlFor="ph-title" className="form-label">Photo Title *</label>
            <input id="ph-title" required className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label htmlFor="ph-url" className="form-label">Image URL *</label>
            <input id="ph-url" type="url" required placeholder="https://images.pexels.com/..." className="form-input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </div>
          <fieldset>
            <legend className="form-label">Category *</legend>
            <div className="flex flex-wrap gap-3 text-sm">
              {(["landscape", "culture", "heritage", "community", "wildlife"] as GalleryCategory[]).map((cat) => (
                <label key={cat} className="inline-flex items-center gap-1.5 capitalize cursor-pointer">
                  <input type="radio" name="phCat" checked={form.category === cat} onChange={() => setForm({ ...form, category: cat })} />
                  {cat}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ph-name" className="form-label">Photographer Name *</label>
              <input id="ph-name" required className="form-input" value={form.photographerName} onChange={(e) => setForm({ ...form, photographerName: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ph-email" className="form-label">Email (optional)</label>
              <input id="ph-email" type="email" className="form-input" value={form.photographerEmail} onChange={(e) => setForm({ ...form, photographerEmail: e.target.value })} />
            </div>
          </div>
          <div>
            <label htmlFor="ph-cap" className="form-label">Caption</label>
            <textarea id="ph-cap" rows={2} className="form-input" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
          </div>
          {subMsg && (
            <p role="status" className={`text-sm p-3 rounded-lg ${subMsg.type === "ok" ? "bg-primary-50 text-primary-800" : "bg-red-50 text-red-700"}`}>
              {subMsg.text}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setSubmitOpen(false)}>Close</Button>
            <Button type="submit" disabled={saving}>{saving ? "Submitting…" : "Submit Photo"}</Button>
          </div>
        </form>
      </ModalDialog>
    </main>
  );
};
