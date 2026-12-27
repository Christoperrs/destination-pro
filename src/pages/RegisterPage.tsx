import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    role: "visitor" as "visitor" | "resident",
    password: "",
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      await register(form);
      navigate("/account", { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pt-28 pb-16 px-4 flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-md border border-gray-200 p-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
          <p className="text-sm text-gray-600">
            Track your tour bookings, event passes, utility bills, and village applications in one place.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="form-label">Full Name *</label>
            <input
              id="reg-name"
              required
              autoComplete="name"
              className="form-input"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="form-label">Email Address *</label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <fieldset>
            <legend className="form-label">Account Type *</legend>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { v: "visitor" as const, l: "Visitor / Traveler" },
                { v: "resident" as const, l: "Village Resident" },
              ].map((opt) => (
                <label
                  key={opt.v}
                  className={`p-3 rounded-lg border cursor-pointer text-center ${
                    form.role === opt.v
                      ? "border-primary-600 bg-primary-50 font-semibold"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="regRole"
                    checked={form.role === opt.v}
                    onChange={() => setForm({ ...form, role: opt.v })}
                    className="mr-1.5"
                  />
                  {opt.l}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-phone" className="form-label">Phone</label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="reg-addr" className="form-label">Address (optional)</label>
              <input
                id="reg-addr"
                autoComplete="street-address"
                className="form-input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label htmlFor="reg-pass" className="form-label">Password (min. 8 characters) *</label>
            <div className="relative">
              <input
                id="reg-pass"
                type={showPass ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                className="form-input pr-11"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                aria-pressed={showPass}
                aria-label={showPass ? "Hide password" : "Show password"}
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-gray-800"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">
              {errorMsg}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            <UserPlus className="w-4 h-4 mr-2" />
            {loading ? "Creating account…" : "Register"}
          </Button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-primary-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
};
