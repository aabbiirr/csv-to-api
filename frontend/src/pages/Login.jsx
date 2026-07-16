import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { ArrowRight } from "@phosphor-icons/react";
import { toast } from "sonner";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back");
      navigate("/dashboard");
    } catch (e2) {
      setErr(formatApiError(e2.response?.data?.detail) || e2.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[#0b0b0d] border-r border-[#27272A] relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <Link to="/" className="relative flex items-center gap-2" data-testid="auth-logo-link">
          <div className="w-6 h-6 bg-[#CCFF00]" />
          <span className="font-heading font-bold text-lg">CSVAPI</span>
        </Link>
        <div className="relative max-w-md">
          <div className="text-xs font-mono uppercase tracking-widest text-[#CCFF00] mb-4">// welcome back</div>
          <h2 className="font-heading text-4xl font-bold tracking-tighter mb-4">
            Your endpoints are waiting.
          </h2>
          <p className="text-[#A1A1AA]">Sign in to manage your projects, datasets, and API keys.</p>
        </div>
        <div className="relative font-mono text-xs text-[#71717A]">
          $ curl -H "x-api-key: •••" api.csvapi.dev/v1/…
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2 mb-10" data-testid="mobile-logo-link">
            <div className="w-6 h-6 bg-[#CCFF00]" />
            <span className="font-heading font-bold text-lg">CSVAPI</span>
          </Link>
          <h1 className="font-heading text-3xl font-bold tracking-tighter mb-2">Sign in</h1>
          <p className="text-[#A1A1AA] text-sm mb-8">Access your dashboard</p>

          <form onSubmit={onSubmit} className="space-y-5" data-testid="login-form">
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-[#71717A] mb-2">Email</label>
              <input
                data-testid="login-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#09090B] border border-[#27272A] px-4 py-3 text-[#FAFAFA] focus:border-[#CCFF00] focus:outline-none transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-[#71717A] mb-2">Password</label>
              <input
                data-testid="login-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#09090B] border border-[#27272A] px-4 py-3 text-[#FAFAFA] focus:border-[#CCFF00] focus:outline-none transition-colors"
                placeholder="••••••••"
              />
            </div>
            {err && (
              <div data-testid="login-error" className="border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5] text-sm px-4 py-3 font-mono">
                {err}
              </div>
            )}
            <button
              data-testid="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full bg-[#CCFF00] text-black font-semibold py-3 hover:bg-[#B3E600] transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {loading ? "Signing in…" : "Sign in"} {!loading && <ArrowRight size={16} weight="bold" />}
            </button>
          </form>

          <p className="mt-8 text-sm text-[#A1A1AA]">
            No account?{" "}
            <Link to="/register" data-testid="go-to-register-link" className="text-[#CCFF00] hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
