import React, { useEffect, useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { Button } from "../../components/Button";
import { StatusBadge } from "../../components/StatusBadge";
import type { DirectoryListing } from "../../types";

export const AdminDirectoryPage: React.FC = () => {
  const [listings, setListings] = useState<DirectoryListing[]>([]);
  const [msg, setMsg] = useState("");

  const load = () => {
    apiRequest<{ listings: DirectoryListing[] }>("/api/directory?all=true")
      .then((r) => setListings(r.listings))
      .catch(() => {});
  };

  useEffect(load, []);

  const setStatus = async (id: number, approvalStatus: "approved" | "rejected") => {
    await apiRequest(`/api/directory/${id}`, {
      method: "PUT",
      body: JSON.stringify({ approvalStatus }),
    });
    setMsg(`Listing marked as ${approvalStatus}.`);
    load();
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this listing?")) return;
    await apiRequest(`/api/directory/${id}`, { method: "DELETE" });
    setMsg("Listing deleted.");
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Village Directory</h1>
        <p className="text-sm text-gray-600">Moderate resident business submissions and manage published listings.</p>
      </div>
      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}

      <div tabIndex={0} role="region" aria-label="Directory moderation table" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id}>
                <th>{l.name}</th>
                <td data-label="Category" className="capitalize">{l.category}</td>
                <td data-label="Contact" className="text-xs">{l.email || l.phone || l.address || "—"}</td>
                <td data-label="Status"><StatusBadge value={l.approvalStatus} /></td>
                <td data-label="Actions">
                  <div className="flex flex-wrap gap-2">
                    {l.approvalStatus !== "approved" && (
                      <Button size="sm" onClick={() => setStatus(l.id, "approved")}>
                        <Check className="w-3.5 h-3.5 mr-1" /> Approve
                      </Button>
                    )}
                    {l.approvalStatus === "pending" && (
                      <Button size="sm" variant="outline" onClick={() => setStatus(l.id, "rejected")}>
                        <X className="w-3.5 h-3.5 mr-1" /> Reject
                      </Button>
                    )}
                    <Button size="sm" variant="danger" onClick={() => remove(l.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
