import React, { useEffect, useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { apiRequest, formatDate } from "../../lib/api";
import { useSettings } from "../../context/SettingsContext";
import { Button } from "../../components/Button";
import { ModalDialog } from "../../components/ModalDialog";
import { StatusBadge } from "../../components/StatusBadge";
import type { NewsArticle, NewsCategory } from "../../types";

const EMPTY = {
  title: "",
  category: "announcement" as NewsCategory,
  summary: "",
  content: "",
  publishedDate: new Date().toISOString().slice(0, 10),
  image: "",
  authorName: "Village Council",
  isActiveAlert: false,
  isPublished: true,
};

export const AdminNewsPage: React.FC = () => {
  const { refreshAlerts } = useSettings();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ articles: NewsArticle[] }>("/api/news?all=true")
      .then((r) => setArticles(r.articles))
      .catch(() => {});
  };

  useEffect(load, []);

  const toggleAlert = async (art: NewsArticle) => {
    await apiRequest(`/api/news/${art.id}`, {
      method: "PUT",
      body: JSON.stringify({ isActiveAlert: !art.isActiveAlert }),
    });
    setMsg(`Alert banner ${!art.isActiveAlert ? "enabled" : "disabled"} for "${art.title}".`);
    await refreshAlerts();
    load();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiRequest(`/api/news/${editingId}`, { method: "PUT", body: JSON.stringify(form) });
      setMsg("Article updated.");
    } else {
      await apiRequest("/api/news", { method: "POST", body: JSON.stringify(form) });
      setMsg("Article published.");
    }
    setOpen(false);
    await refreshAlerts();
    load();
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this article?")) return;
    await apiRequest(`/api/news/${id}`, { method: "DELETE" });
    await refreshAlerts();
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">News &amp; Emergency Alerts</h1>
          <p className="text-sm text-gray-600">Publish village updates and control the site-wide emergency alert bar.</p>
        </div>
        <Button onClick={() => { setEditingId(null); setForm(EMPTY); setOpen(true); }}>
          <Plus className="w-4 h-4 mr-1.5" /> New Article
        </Button>
      </div>
      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <div tabIndex={0} role="region" aria-label="News articles table" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Published</th>
              <th>Site Alert Banner</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.id}>
                <th>{a.title}</th>
                <td data-label="Category"><StatusBadge value={a.category} /></td>
                <td data-label="Published">{formatDate(a.publishedDate)}</td>
                <td data-label="Alert Banner">
                  <Button size="sm" variant={a.isActiveAlert ? "danger" : "outline"} onClick={() => toggleAlert(a)}>
                    <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                    {a.isActiveAlert ? "Active" : "Off"}
                  </Button>
                </td>
                <td data-label="Actions">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => {
                      setEditingId(a.id);
                      setForm({
                        title: a.title,
                        category: a.category,
                        summary: a.summary,
                        content: a.content,
                        publishedDate: a.publishedDate,
                        image: a.image || "",
                        authorName: a.authorName,
                        isActiveAlert: a.isActiveAlert,
                        isPublished: a.isPublished,
                      });
                      setOpen(true);
                    }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button size="sm" variant="danger" onClick={() => remove(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog open={open} onClose={() => setOpen(false)} title={editingId ? "Edit Article" : "New Article"} wide>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="nw-title" className="form-label">Title *</label>
              <input id="nw-title" required className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label htmlFor="nw-cat" className="form-label">Category *</label>
              <select id="nw-cat" className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NewsCategory })}>
                <option value="announcement">Announcement</option>
                <option value="update">Update</option>
                <option value="emergency">Emergency</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="nw-sum" className="form-label">Summary</label>
            <input id="nw-sum" className="form-input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div>
            <label htmlFor="nw-content" className="form-label">Full Content *</label>
            <textarea id="nw-content" rows={5} required className="form-input" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="nw-date" className="form-label">Publish Date</label>
              <input id="nw-date" type="date" className="form-input" value={form.publishedDate} onChange={(e) => setForm({ ...form, publishedDate: e.target.value })} />
            </div>
            <div>
              <label htmlFor="nw-auth" className="form-label">Author</label>
              <input id="nw-auth" className="form-input" value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
            </div>
            <div>
              <label htmlFor="nw-img" className="form-label">Image URL</label>
              <input id="nw-img" type="url" className="form-input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isActiveAlert} onChange={(e) => setForm({ ...form, isActiveAlert: e.target.checked })} /> Pin as Site-Wide Emergency Alert</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published</label>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Article</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
