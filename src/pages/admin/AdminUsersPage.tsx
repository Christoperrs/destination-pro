import React, { useEffect, useState } from "react";
import { apiRequest, formatDate } from "../../lib/api";
import { Button } from "../../components/Button";
import { StatusBadge } from "../../components/StatusBadge";
import type { User, UserRole } from "../../types";

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = () => {
    apiRequest<{ users: User[] }>("/api/users")
      .then((r) => setUsers(r.users))
      .catch(() => {});
  };

  useEffect(load, []);

  const updateUser = async (id: number, patch: { role?: UserRole; isActive?: boolean }) => {
    setErr("");
    try {
      await apiRequest(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setMsg("User account updated.");
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to update user.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">User Accounts</h1>
        <p className="text-sm text-gray-600">Manage visitor, resident, and administrator permissions.</p>
      </div>
      {msg && <p role="status" className="text-sm bg-primary-50 text-primary-800 px-4 py-2 rounded-lg">{msg}</p>}
      {err && <p role="alert" className="text-sm bg-red-50 text-red-700 px-4 py-2 rounded-lg">{err}</p>}

      <div tabIndex={0} role="region" aria-label="Users table" className="table-wrapper">
        <table className="responsive-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <th>{u.fullName}</th>
                <td data-label="Email">{u.email}</td>
                <td data-label="Role">
                  <select
                    aria-label={`Role for ${u.fullName}`}
                    className="border border-gray-300 rounded px-2 py-1 text-xs"
                    value={u.role}
                    onChange={(e) => updateUser(u.id, { role: e.target.value as UserRole })}
                  >
                    <option value="visitor">Visitor</option>
                    <option value="resident">Resident</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td data-label="Status"><StatusBadge value={u.isActive ? "active" : "cancelled"} /></td>
                <td data-label="Joined">{formatDate(u.createdAt)}</td>
                <td data-label="Actions">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
