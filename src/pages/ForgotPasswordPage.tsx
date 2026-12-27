import React, { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { apiRequest } from "../lib/api";
import { Button } from "../components/Button";

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [generatedToken, setGeneratedToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await apiRequest<{ message: string; resetToken?: string }>(
        "/api/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email }) }
      );
      setMsg(res.message);
      if (res.resetToken) {
        setGeneratedToken(res.resetToken);
        setToken(res.resetToken);
      }
      setStep("reset");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await apiRequest<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, token, newPassword }),
      });
      setMsg(res.message);
      setStep("done");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pt-28 pb-16 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-200 p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Reset Password</h1>
        </div>

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-sm text-gray-600">
              Enter your registered email address to generate a temporary reset code.
            </p>
            <div>
              <label htmlFor="fp-email" className="form-label">Email Address *</label>
              <input id="fp-email" type="email" required className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {err && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{err}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Generating…" : "Send Reset Code"}
            </Button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-sm text-primary-800 bg-primary-50 p-3 rounded-lg">{msg}</p>
            {generatedToken && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-center">
                <span className="block text-xs text-amber-800">Demo Reset Code</span>
                <strong className="font-mono text-lg text-amber-900">{generatedToken}</strong>
              </div>
            )}
            <div>
              <label htmlFor="rp-token" className="form-label">Reset Code *</label>
              <input id="rp-token" required className="form-input font-mono uppercase" value={token} onChange={(e) => setToken(e.target.value)} />
            </div>
            <div>
              <label htmlFor="rp-pass" className="form-label">New Password (min 8 chars) *</label>
              <input id="rp-pass" type="password" required minLength={8} autoComplete="new-password" className="form-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            {err && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{err}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Updating…" : "Set New Password"}
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center space-y-4">
            <p className="text-sm text-primary-800 bg-primary-50 p-4 rounded-lg">{msg}</p>
            <Link to="/login"><Button className="w-full">Go to Sign In</Button></Link>
          </div>
        )}

        <p className="text-center text-sm mt-6">
          <Link to="/login" className="text-primary-600 hover:underline">Back to Sign In</Link>
        </p>
      </div>
    </main>
  );
};
