import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../Context/AuthContext";
import PropertyBuilding3D from "../components/threeD/PropertyBuilding3D";

function Login() {
  const { loginWithGoogle, user, loading } = useAuth();

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06122B]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");

    if (!credentialResponse.credential) {
      setError("Google authentication failed.");
      return;
    }

    try {
      setSubmitting(true);
      await loginWithGoogle(credentialResponse.credential);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#06122B] via-[#0B1F4A] to-[#0E295C] p-3 sm:p-6 lg:p-8">
      {/* Ambient background lights */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-80 w-80 rounded-full bg-blue-500/25 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-cyan-400/20 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 grid w-full max-w-6xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-[0_25px_70px_-15px_rgba(2,6,23,0.7)] lg:min-h-[660px] lg:grid-cols-12"
      >
        {/* Left / Top 3D Showcase */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#081736] via-[#0E2556] to-[#15367A] p-5 text-white sm:p-8 lg:col-span-7 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-8 h-64 w-64 rounded-full bg-blue-500/25 blur-3xl" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link to="/home" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/30">
                <Building2 size={21} />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight sm:text-xl">
                  RentFlow
                </h1>
                <p className="text-[11px] font-medium text-sky-200/80">
                  Smart Rental OS
                </p>
              </div>
            </Link>

            <Link
              to="/home"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-md transition hover:bg-white/20"
            >
              <ArrowLeft size={13} />
              Home
            </Link>
          </div>

          {/* Interactive 3D Building Canvas (Visible on BOTH Mobile & Desktop) */}
          <div className="relative z-10 my-4 overflow-hidden rounded-2xl border border-white/15 bg-[#06132E]/70 shadow-inner sm:my-6">
            <PropertyBuilding3D
              occupiedRooms={7}
              vacantRooms={4}
              maintenanceRooms={1}
              totalRooms={12}
              heightClass="h-[205px] sm:h-[250px] lg:h-[290px]"
              badgeText="Drag to Orbit 3D Property"
            />
          </div>

          {/* Bottom Copy (Desktop + Compact Mobile) */}
          <div className="relative z-10">
            <div className="hidden sm:block">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                <Sparkles size={13} />
                Property management, simplified
              </div>

              <h2 className="max-w-lg text-2xl font-extrabold leading-tight lg:text-3xl">
                Manage your rental portfolio with confidence.
              </h2>

              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-sky-100/80">
                Track rooms, tenants, electricity billing, and payments from one
                responsive workspace.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-sky-100/90 sm:grid-cols-3 lg:mt-6">
              {[
                "Live Room Tracking",
                "Meter-Synced Invoices",
                "Instant Collections",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-sm"
                >
                  <CheckCircle2 size={15} className="shrink-0 text-cyan-300" />
                  <span className="truncate font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right / Bottom Auth Panel */}
        <div className="flex items-center justify-center bg-white px-5 py-8 sm:px-10 sm:py-12 lg:col-span-5 lg:px-10">
          <div className="w-full max-w-md">
            <div className="mb-7">
              <div className="mb-4 inline-flex rounded-2xl bg-blue-50 p-3 text-blue-600 ring-1 ring-blue-100">
                <KeyRound size={24} />
              </div>

              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back
              </h2>

              <p className="mt-1.5 text-sm text-slate-500">
                Sign in with your Google account to open your property
                dashboard.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/50 to-white p-5 shadow-xs sm:p-6">
              <p className="mb-4 text-center text-sm font-semibold text-slate-700">
                Continue with Google
              </p>

              <div className="flex min-h-[44px] w-full items-center justify-center overflow-hidden">
                {submitting ? (
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-blue-600">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    Signing you in...
                  </div>
                ) : (
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => setError("Google sign-in was unsuccessful.")}
                    theme="outline"
                    size="large"
                    shape="pill"
                    text="continue_with"
                    width="280"
                  />
                )}
              </div>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                SECURE AUTHENTICATION
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
              <div className="flex gap-3">
                <ShieldCheck className="shrink-0 text-emerald-600" size={20} />

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Protected owner workspace
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Encrypted Google OAuth sign-in with automatic session
                    refresh and protected API access.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} RentFlow. Mobile &amp; Web ready.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default Login;
