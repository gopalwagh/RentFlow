
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Navigate } from "react-router-dom";
import {
  Building2,
  ShieldCheck,
  ArrowRight,
  KeyRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Login() {
  const { loginWithGoogle, user, loading } = useAuth();

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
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
        err.response?.data?.message ||
        "Unable to sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-2">

        {/* Left section */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#102B5C] p-12 text-white lg:flex">

          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-3">
              <Building2 size={28} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">RentFlow</h1>
              <p className="text-xs text-blue-200">
                Smart Rental Management
              </p>
            </div>
          </div>

          <div className="relative z-10">
            <div className="mb-6 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-blue-100">
              Property management, simplified
            </div>

            <h2 className="max-w-lg text-5xl font-bold leading-tight">
              Manage your rental business with confidence.
            </h2>

            <p className="mt-6 max-w-md text-lg leading-8 text-blue-100">
              Manage rooms, tenants, allocations, invoices and
              payments from one simple dashboard.
            </p>

            <div className="mt-10 space-y-4 text-sm text-blue-100">
              {[
                "Track room availability and occupancy",
                "Manage tenant allocations and billing",
                "Keep payments and deposits organized",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <ShieldCheck size={19} className="text-cyan-300" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-sm text-blue-200">
            © 2026 RentFlow. All rights reserved.
          </p>
        </div>

        {/* Right section */}
        <div className="flex items-center justify-center px-6 py-12 sm:px-12">
          <div className="w-full max-w-md">

            <div className="mb-10 lg:hidden">
              <div className="flex items-center gap-3 text-blue-900">
                <Building2 size={30} />
                <span className="text-2xl font-bold">RentFlow</span>
              </div>
            </div>

            <div className="mb-8">
              <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600">
                <KeyRound size={25} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Welcome back
              </h2>

              <p className="mt-2 text-slate-500">
                Sign in to access your property dashboard.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 p-5">
              <p className="mb-5 text-sm font-semibold text-slate-700">
                Continue with your Google account
              </p>

              <div className="flex justify-center">
                {submitting ? (
                  <div className="flex items-center gap-2 text-sm text-blue-600">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    Signing you in...
                  </div>
                ) : (
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => setError("Google sign-in was unsuccessful.")}
                    theme="outline"
                    size="large"
                    shape="rectangular"
                    text="continue_with"
                    width="320"
                  />
                )}
              </div>
            </div>

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400">
                SECURE AUTHENTICATION
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex gap-3">
                <ShieldCheck className="shrink-0 text-emerald-600" />

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Your account is protected
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Secure Google authentication with protected
                    session management.
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              By continuing, you agree to our Terms of Service
              and Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
