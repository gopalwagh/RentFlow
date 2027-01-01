import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  ArrowRight,
  BedDouble,
  Zap,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Users,
  CheckCircle2,
  Menu,
  X,
  BarChart3,
  LayoutDashboard,
} from "lucide-react";

import { useAuth } from "../Context/AuthContext";
import PropertyBuilding3D from "../components/threeD/PropertyBuilding3D";
import TiltCard3D from "../components/threeD/TiltCard3D";

const features = [
  {
    icon: BedDouble,
    title: "Smart Room Inventory",
    description:
      "Track vacant, occupied, and maintenance rooms in real time with rent snapshots and capacity rules.",
    badge: "Live Status",
    color: "from-blue-500 to-sky-500",
    bg: "bg-blue-50 text-blue-600 ring-blue-100",
  },
  {
    icon: Zap,
    title: "Meter-Synced Billing",
    description:
      "Auto-fetch previous meter readings and compute electricity + rent invoices in seconds without spreadsheets.",
    badge: "Zero Errors",
    color: "from-cyan-500 to-teal-500",
    bg: "bg-cyan-50 text-cyan-600 ring-cyan-100",
  },
  {
    icon: CreditCard,
    title: "Instant Collections",
    description:
      "Record cash, UPI, or bank transfers with partial payment tracking and automatic remaining balance updates.",
    badge: "UPI & Cash",
    color: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  },
  {
    icon: Users,
    title: "Seamless Move-In & Out",
    description:
      "Onboard tenants, manage family/member counts, and close allocations cleanly with final meter settlement.",
    badge: "Full Lifecycle",
    color: "from-indigo-500 to-blue-600",
    bg: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  },
];

const steps = [
  {
    num: "01",
    title: "Set up your rooms",
    text: "Add rooms with monthly rent, capacity, and availability status in under a minute.",
  },
  {
    num: "02",
    title: "Allocate tenants",
    text: "Assign tenants with initial meter readings and per-unit electricity rates.",
  },
  {
    num: "03",
    title: "Bill & collect effortlessly",
    text: "Generate monthly bills automatically and track every rupee collected or pending.",
  },
];

export default function Home() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryPath = user ? "/dashboard" : "/login";
  const primaryLabel = user ? "Open Dashboard" : "Get Started";

  return (
    <div className="min-h-screen bg-[#06122B] text-white selection:bg-cyan-400 selection:text-slate-950">
      {/* Ambient background mesh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-600/25 blur-[120px]" />
        <div className="absolute right-0 top-1/4 h-96 w-96 rounded-full bg-cyan-500/20 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-indigo-500/20 blur-[120px]" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06122B]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
          <Link to="/home" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/30">
              <Building2 size={21} className="text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                RentFlow
              </span>
              <span className="hidden text-[11px] font-medium text-sky-300/80 sm:block">
                3D Smart Property OS
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-sky-100/80 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#workflow" className="transition hover:text-white">
              Workflow
            </a>
            <a href="#preview3d" className="transition hover:text-white">
              3D Tour
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {!user && (
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-sky-100 transition hover:bg-white/10 hover:text-white"
              >
                Sign In
              </Link>
            )}

            <Link
              to={primaryPath}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              {user && <LayoutDashboard size={16} />}
              {primaryLabel}
              <ArrowRight size={16} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white md:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#081736] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-sky-100 hover:bg-white/10"
              >
                Features
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-sky-100 hover:bg-white/10"
              >
                Workflow
              </a>
              <a
                href="#preview3d"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-sky-100 hover:bg-white/10"
              >
                3D Building Tour
              </a>
              <Link
                to={primaryPath}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg"
              >
                {primaryLabel}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="preview3d"
        className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24 lg:pt-20"
      >
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-200">
              <Sparkles size={14} className="text-cyan-300" />
              Next-Gen Rental Property Experience
            </div>

            <h1 className="mt-5 text-3xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Manage every room &amp; tenant in{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-blue-400 bg-clip-text text-transparent">
                interactive 3D clarity.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-sky-100/80 sm:text-lg">
              RentFlow unifies room availability, tenant onboarding, electricity
              meter readings, invoicing, and payment collections in a fast,
              mobile-first dashboard built for property owners.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to={primaryPath}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-400 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98] sm:text-base"
              >
                {primaryLabel}
                <ArrowRight size={18} />
              </Link>

              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10 sm:text-base"
              >
                Explore Features
              </a>
            </div>

            {/* Trust indicators */}
            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:max-w-lg sm:gap-6">
              <div>
                <p className="text-xl font-extrabold text-white sm:text-2xl">
                  100%
                </p>
                <p className="mt-0.5 text-xs text-sky-200/75">
                  Meter Accuracy
                </p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-cyan-300 sm:text-2xl">
                  Real-time
                </p>
                <p className="mt-0.5 text-xs text-sky-200/75">
                  Occupancy Sync
                </p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-emerald-300 sm:text-2xl">
                  Mobile
                </p>
                <p className="mt-0.5 text-xs text-sky-200/75">
                  &amp; Web Ready
                </p>
              </div>
            </div>
          </motion.div>

          {/* 3D Interactive Architectural Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-white/10 to-white/[0.03] p-2 shadow-2xl shadow-blue-950/60 backdrop-blur-xl sm:p-3">
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0A1C42] via-[#0E2759] to-[#071530]">
                <PropertyBuilding3D
                  occupiedRooms={8}
                  vacantRooms={3}
                  maintenanceRooms={1}
                  totalRooms={12}
                  heightClass="h-[310px] sm:h-[380px] lg:h-[430px]"
                  badgeText="3D Smart Property Twin"
                />
              </div>

              {/* Floating 3D stat strip below canvas */}
              <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-md">
                  <p className="text-[11px] font-medium text-sky-200/75">
                    Occupancy
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-emerald-300 sm:text-base">
                    67% Active
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-md">
                  <p className="text-[11px] font-medium text-sky-200/75">
                    Billing
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-cyan-300 sm:text-base">
                    Auto Meter
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur-md">
                  <p className="text-[11px] font-medium text-sky-200/75">
                    Collections
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-white sm:text-base">
                    UPI / Cash
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Light Surface Features Section */}
      <section
        id="features"
        className="relative z-10 rounded-t-[2rem] bg-slate-50 px-4 py-16 text-slate-900 sm:rounded-t-[3rem] sm:px-6 sm:py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
              <BarChart3 size={14} />
              Built for Modern Owners
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to run your rental portfolio
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Designed for quick one-hand mobile updates on the go and deep
              analytics on desktop screens.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <TiltCard3D
                  key={feat.title}
                  className="rounded-2xl border border-sky-100 bg-white p-6 shadow-[0_6px_24px_-8px_rgba(37,99,235,0.12)]"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ring-1 ${feat.bg}`}>
                      <Icon size={22} />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      {feat.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feat.description}
                  </p>
                </TiltCard3D>
              );
            })}
          </div>

          {/* Workflow Steps */}
          <div id="workflow" className="mt-20">
            <div className="rounded-3xl border border-sky-100 bg-gradient-to-br from-[#0B1F44] via-[#102B5C] to-[#1D4ED8] p-6 text-white shadow-xl sm:p-10 lg:p-12">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                    <ShieldCheck size={14} />
                    Simple 3-Step Flow
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                    From empty room to settled rent in minutes
                  </h2>
                </div>

                <Link
                  to={primaryPath}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-lg transition hover:bg-sky-50 lg:self-auto"
                >
                  {primaryLabel}
                  <ArrowRight size={16} />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
                {steps.map((step) => (
                  <div
                    key={step.num}
                    className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md"
                  >
                    <span className="inline-block rounded-lg bg-cyan-400/20 px-2.5 py-1 font-mono text-xs font-bold text-cyan-200">
                      STEP {step.num}
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-sky-100/80">
                      {step.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="mt-16 flex flex-col items-center justify-between gap-6 rounded-3xl border border-sky-200/80 bg-white p-6 text-center shadow-sm sm:flex-row sm:p-8 sm:text-left">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
                <CheckCircle2 size={15} />
                Google Secure Sign-In
              </div>
              <h3 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
                Ready to simplify your rental management?
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Sign in with Google and start managing your property in seconds.
              </p>
            </div>

            <Link
              to={primaryPath}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 sm:w-auto"
            >
              {primaryLabel}
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>

        {/* Footer */}
        <footer className="mx-auto mt-16 max-w-7xl border-t border-slate-200 pt-8 text-center text-xs text-slate-500 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>© {new Date().getFullYear()} RentFlow. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">
            Smart Rental Property Management · Mobile &amp; Web
          </p>
        </footer>
      </section>
    </div>
  );
}
