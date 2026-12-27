import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { apiRequest, formatCurrency, formatDate } from "../../lib/api";
import { Button } from "../../components/Button";
import { ModalDialog } from "../../components/ModalDialog";
import { StatusBadge } from "../../components/StatusBadge";
import type { EventCategory, EventRsvp, VillageEvent } from "../../types";

const EMPTY = {
  title: "",
  category: "cultural" as EventCategory,
  description: "",
  eventDate: "2027-08-20",
  timeRange: "10:00 AM - 4:00 PM",
  location: "Village Square",
  image: "https://images.pexels.com/photos/2526105/pexels-photo-2526105.jpeg",
  capacity: 150,
  ticketPrice: 0,
  organizer: "Emerald Valley Tourism Board",
  isFeatured: false,
  isActive: true,
};

export const AdminEventsPage: React.FC = () => {
  const [events, setEvents] = useState<VillageEvent[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [rsvpModalEvent, setRsvpModalEvent] = useState<VillageEvent | null>(null);
  const [rsvps, setRsvps] = useState<EventRsvp[]>([]);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ events: VillageEvent[] }>("/api/events?all=true")
      .then((r) => setEvents(r.events))
      .catch(() => {});
  };

  useEffect(load, []);

  const openRsvps = async (ev: VillageEvent) => {
    setRsvpModalEvent(ev);
    const res = await apiRequest<{ rsvps: EventRsvp[] }>(`/api/event-rsvps?eventId=${ev.id}`);
    setRsvps(res.rsvps);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiRequest(`/api/events/${editingId}`, { method: "PUT", body: JSON.stringify(form) });
      setMsg("Event updated.");
    } else {
      await apiRequest("/api/events", { method: "POST", body: JSON.stringify(form) });
      setMsg("Event created.");
    }
    setOpen(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this event and its RSVPs?")) return;
    await apiRequest(`/api/events/${id}`, { method: "DELETE" });
    setMsg("Event deleted.");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Events &amp; RSVPs</h1>
          <p className="text-sm text-gray-600">Create festivals and inspect live attendee rosters.</p>
        </div>
        <Button onClick={() => { setEditingId(null); setForm(EMPTY); setOpen(true); }}>
          <Plus className="w-4 h-4 mr-1.5" /> New Event
        </Button>
      </div>

      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <div tabIndex={0} role="region" aria-label="Events table" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Date</th>
              <th>Category</th>
              <th>Attendance</th>
              <th>Price</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev.id}>
                <th>{ev.title}{ev.isFeatured && <span className="ml-2 text-xs text-amber-600">★</span>}</th>
                <td data-label="Date">{formatDate(ev.eventDate)}</td>
                <td data-label="Category" className="capitalize">{ev.category}</td>
                <td data-label="Attendance">{ev.registeredCount} / {ev.capacity}</td>
                <td data-label="Price">{ev.ticketPrice === 0 ? "Free" : formatCurrency(ev.ticketPrice)}</td>
                <td data-label="Actions">
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => openRsvps(ev)}><Users className="w-3.5 h-3.5 mr-1" /> RSVPs</Button>
                    <Button size="sm" variant="outline" onClick={() => {
                      setEditingId(ev.id);
                      setForm({
                        title: ev.title,
                        category: ev.category,
                        description: ev.description,
                        eventDate: ev.eventDate,
                        timeRange: ev.timeRange,
                        location: ev.location,
                        image: ev.image,
                        capacity: ev.capacity,
                        ticketPrice: ev.ticketPrice,
                        organizer: ev.organizer,
                        isFeatured: ev.isFeatured,
                        isActive: ev.isActive,
                      });
                      setOpen(true);
                    }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(ev.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog open={open} onClose={() => setOpen(false)} title={editingId ? "Edit Event" : "Create Event"} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-title" className="form-label">Title *</label>
              <input id="ev-title" required className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ev-cat" className="form-label">Category *</label>
              <select id="ev-cat" className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EventCategory })}>
                <option value="cultural">Cultural</option>
                <option value="community">Community</option>
                <option value="religious">Religious</option>
                <option value="recreational">Recreational</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ev-desc" className="form-label">Description *</label>
            <textarea id="ev-desc" rows={3} required className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ev-date" className="form-label">Event Date *</label>
              <input id="ev-date" type="date" required className="form-input" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ev-time" className="form-label">Time Range *</label>
              <input id="ev-time" required className="form-input" value={form.timeRange} onChange={(e) => setForm({ ...form, timeRange: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ev-loc" className="form-label">Location *</label>
              <input id="ev-loc" required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ev-cap" className="form-label">Capacity</label>
              <input id="ev-cap" type="number" min={1} className="form-input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="ev-price" className="form-label">Ticket Price ($)</label>
              <input id="ev-price" type="number" step="0.01" min={0} className="form-input" value={form.ticketPrice} onChange={(e) => setForm({ ...form, ticketPrice: Number(e.target.value) })} />
            </div>
            <div>
              <label htmlFor="ev-org" className="form-label">Organizer</label>
              <input id="ev-org" className="form-input" value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} />
            </div>
          </div>
          <div>
            <label htmlFor="ev-img" className="form-label">Image URL *</label>
            <input id="ev-img" type="url" required className="form-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          </div>
          <div className="flex gap-6 text-sm">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured Banner</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={Boolean(rsvpModalEvent)} onClose={() => setRsvpModalEvent(null)} title={`RSVPs: ${rsvpModalEvent?.title || ""}`} wide>
        <div className="table-wrapper">
          <table className="responsive-table">
            <thead>
              <tr><th>Ref</th><th>Attendee</th><th>Email</th><th>Tickets</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rsvps.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-6 text-gray-500">No RSVPs yet.</td></tr>
              ) : (
                rsvps.map((r) => (
                  <tr key={r.id}>
                    <th className="font-mono text-xs">{r.rsvpRef}</th>
                    <td data-label="Attendee">{r.attendeeName}</td>
                    <td data-label="Email">{r.attendeeEmail}</td>
                    <td data-label="Tickets">{r.ticketsCount}</td>
                    <td data-label="Status"><StatusBadge value={r.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </ModalDialog>
    </div>
  );
};
