import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiRequest, formatCurrency } from "../../lib/api";
import { Button } from "../../components/Button";
import { ModalDialog } from "../../components/ModalDialog";
import { StatusBadge } from "../../components/StatusBadge";
import type { Attraction, AttractionCategory } from "../../types";

const EMPTY = {
  name: "",
  category: "natural" as AttractionCategory,
  description: "",
  highlights: "",
  image: "https://images.pexels.com/photos/358457/pexels-photo-358457.jpeg",
  lat: 34.0522,
  lng: -118.2437,
  openingHours: "Daily, 8:00 AM - 6:00 PM",
  entryFee: 0,
  guideFee: 20,
  maxDailyVisitors: 100,
  featured: false,
  isActive: true,
};

export const AdminAttractionsPage: React.FC = () => {
  const [items, setItems] = useState<Attraction[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ attractions: Attraction[] }>("/api/attractions?all=true")
      .then((r) => setItems(r.attractions))
      .catch(() => {});
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (a: Attraction) => {
    setEditingId(a.id);
    setForm({
      name: a.name,
      category: a.category,
      description: a.description,
      highlights: a.highlights.join(", "),
      image: a.image,
      lat: a.lat,
      lng: a.lng,
      openingHours: a.openingHours,
      entryFee: a.entryFee,
      guideFee: a.guideFee,
      maxDailyVisitors: a.maxDailyVisitors,
      featured: a.featured,
      isActive: a.isActive,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      highlights: form.highlights.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (editingId) {
      await apiRequest(`/api/attractions/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      setMsg("Attraction updated.");
    } else {
      await apiRequest("/api/attractions", { method: "POST", body: JSON.stringify(payload) });
      setMsg("Attraction created.");
    }
    setOpen(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this attraction?")) return;
    await apiRequest(`/api/attractions/${id}`, { method: "DELETE" });
    setMsg("Attraction deleted.");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Attractions</h1>
          <p className="text-sm text-gray-600">Manage destinations, fees, map coordinates, and daily limits.</p>
        </div>
        <Button onClick={openCreate}><Plus className="w-4 h-4 mr-1.5" /> Add Attraction</Button>
      </div>

      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <div tabIndex={0} role="region" aria-label="Attractions management" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Fees</th>
              <th>Capacity</th>
              <th>Rating</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id}>
                <th>{a.name}{a.featured && <span className="ml-2 text-xs text-amber-600">★ Featured</span>}</th>
                <td data-label="Category" className="capitalize">{a.category}</td>
                <td data-label="Fees">{a.entryFee === 0 ? "Free" : formatCurrency(a.entryFee)} / Guide {formatCurrency(a.guideFee)}</td>
                <td data-label="Capacity">{a.maxDailyVisitors}/day</td>
                <td data-label="Rating">{a.ratingAvg.toFixed(1)} ({a.reviewCount})</td>
                <td data-label="Status"><StatusBadge value={a.isActive ? "active" : "cancelled"} /></td>
                <td data-label="Actions">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(a)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog open={open} onClose={() => setOpen(false)} title={editingId ? "Edit Attraction" : "New Attraction"} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="at-name" className="form-label">Name *</label>
              <input id="at-name" required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="at-cat" className="form-label">Category *</label>
              <select id="at-cat" className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AttractionCategory })}>
                <option value="natural">Natural</option>
                <option value="cultural">Cultural</option>
                <option value="historical">Historical</option>
                <option value="recreational">Recreational</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="at-desc" className="form-label">Description *</label>
            <textarea id="at-desc" rows={3} required className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label htmlFor="at-hi" className="form-label">Highlights (comma-separated)</label>
            <input id="at-hi" className="form-input" value={form.highlights} onChange={(e) => setForm({ ...form, highlights: e.target.value })} />
          </div>
          <div>
            <label htmlFor="at-img" className="form-label">Image URL *</label>
            <input id="at-img" type="url" required className="form-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="at-fee" className="form-label">Entry Fee ($)</label>
              <input id="at-fee" type="number" step="0.01" min={0} className="form-input" value={form.entryFee} onChange={(e) => setForm({ ...form, entryFee: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="at-gfee" className="form-label">Guide Fee ($)</label>
              <input id="at-gfee" type="number" step="0.01" min={0} className="form-input" value={form.guideFee} onChange={(e) => setForm({ ...form, guideFee: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="at-cap" className="form-label">Max/Day</label>
              <input id="at-cap" type="number" min={1} className="form-input" value={form.maxDailyVisitors} onChange={(e) => setForm({ ...form, maxDailyVisitors: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="at-hrs" className="form-label">Hours</label>
              <input id="at-hrs" className="form-input" value={form.openingHours} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="at-lat" className="form-label">Latitude</label>
              <input id="at-lat" type="number" step="any" className="form-input" value={form.lat} onChange={(e) => setForm({ ...form, lat: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="at-lng" className="form-label">Longitude</label>
              <input id="at-lng" type="number" step="any" className="form-input" value={form.lng} onChange={(e) => setForm({ ...form, lng: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured on Home</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Attraction</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
