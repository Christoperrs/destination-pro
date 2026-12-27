import React, { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { useSettings } from "../../context/SettingsContext";
import { Button } from "../../components/Button";

const FIELDS = [
  { key: "village_name", label: "Village Name" },
  { key: "tagline", label: "Header Tagline" },
  { key: "location_short", label: "Short Location" },
  { key: "address", label: "Full Address" },
  { key: "phone", label: "Official Phone" },
  { key: "email", label: "Public Email" },
  { key: "support_email", label: "Support Email" },
  { key: "office_hours", label: "Tourism Office Hours" },
  { key: "hall_rate_morning", label: "Hall Morning Rate ($)" },
  { key: "hall_rate_afternoon", label: "Hall Afternoon Rate ($)" },
  { key: "hall_rate_full_day", label: "Hall Full-Day Rate ($)" },
  { key: "utility_admin_fee", label: "Utility Admin Fee ($)" },
];

export const AdminSettingsPage: React.FC = () => {
  const { settings, refreshSettings } = useSettings();
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      await apiRequest("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ settings: form }),
      });
      await refreshSettings();
      setMsg("Village settings saved and applied live.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Village Settings</h1>
        <p className="text-sm text-gray-600">Changes update the header, footer, hall rental rates, and utility fees live.</p>
      </div>
      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <form onSubmit={handleSave} className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={`set-${f.key}`} className="form-label">{f.label}</label>
            <input
              id={`set-${f.key}`}
              className="form-input"
              value={form[f.key] ?? ""}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
          </div>
        ))}
        <div className="sm:col-span-2 pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
};
