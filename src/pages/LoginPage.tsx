import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/Button";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      const u = await login(email, password);
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(u.role === "admin" ? "/admin" : "/account", { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMsg("");
  };

  return (
    <main className="min-h-screen bg-gray-50 pt-28 pb-16 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-200 p-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h1>
          <p className="text-sm text-gray-600">Sign in to manage bookings, RSVPs, and village services.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="form-label">Email Address *</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              {...({ autoCorrect: "off", autoCapitalize: "none", spellCheck: false } as Record<string, unknown>)}
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="login-pass" className="form-label mb-0">Password *</label>
              <Link to="/forgot-password" className="text-xs text-primary-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-pass"
                type={showPass ? "text" : "password"}
                required
                autoComplete="current-password"
                className="form-input pr-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            <LogIn className="w-4 h-4 mr-2" />
            {loading ? "Signing in…" : "Sign In"}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200 space-y-2">
          <p className="text-xs text-gray-500 text-center">Quick-fill demo accounts:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("admin@emeraldvalley.com", "Admin123!")}
              className="text-xs py-2 px-3 rounded-lg border border-secondary-200 bg-secondary-50 text-secondary-800 hover:bg-secondary-100 font-medium"
            >
              Demo Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo("visitor@emeraldvalley.com", "Visitor123!")}
              className="text-xs py-2 px-3 rounded-lg border border-primary-200 bg-primary-50 text-primary-800 hover:bg-primary-100 font-medium"
            >
              Demo Resident
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-gray-600 mt-6">
          New to Emerald Valley?{" "}
          <Link to="/register" className="text-primary-600 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
};
