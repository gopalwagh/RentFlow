import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  BedDouble,
  Users,
  DoorOpen,
  Wrench,
  Wallet,
  TrendingUp,
  Zap,
  Clock,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  CalendarDays,
  Receipt,
  Activity,
  ClipboardList,
  FileText,
  Sparkles,
} from "lucide-react";

import { getDashboard } from "../api.js";
import PropertyBuilding3D from "../components/threeD/PropertyBuilding3D";
import TiltCard3D from "../components/threeD/TiltCard3D";

// ---------- Helpers ----------

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(value || 0);

// ---------- Animation ----------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

// ---------- Components ----------

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <motion.div variants={itemVariants}>
      <TiltCard3D
        maxTilt={5}
        className="group relative h-full overflow-hidden rounded-2xl border border-sky-100/90 bg-white p-4 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.07)] transition-all duration-300 hover:border-blue-300 hover:shadow-[0_14px_26px_-8px_rgba(37,99,235,0.18)] sm:p-5"
      >
        <div
          className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-[0.12] blur-2xl transition-opacity duration-300 group-hover:opacity-25 ${color.bg}`}
        />

        <div className="relative flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
              {title}
            </p>

            <h3 className="mt-2 truncate text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
              {value}
            </h3>

            <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-500 sm:mt-2 sm:text-xs">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${color.dot}`} />
              <span className="truncate">{subtitle}</span>
            </p>
          </div>

          <div
            className={`shrink-0 rounded-xl p-2.5 ring-1 ring-inset transition-transform duration-300 group-hover:scale-105 sm:p-3 ${color.icon}`}
          >
            <Icon size={19} strokeWidth={2.1} />
          </div>
        </div>

        <div
          className={`absolute bottom-0 left-0 h-1 w-0 ${color.bar} transition-all duration-300 group-hover:w-full`}
        />
      </TiltCard3D>
    </motion.div>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <div className="h-3.5 w-20 rounded-md bg-sky-100/80" />
          <div className="h-6 w-24 rounded-md bg-slate-200/80 sm:h-7 sm:w-32" />
          <div className="h-3 w-24 rounded-md bg-slate-100" />
        </div>
        <div className="h-10 w-10 rounded-xl bg-sky-50" />
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-2.5 px-4 text-center">
      <div className="rounded-full bg-sky-50 p-3 text-blue-400 ring-1 ring-sky-100">
        <Activity size={24} />
      </div>
      <p className="text-sm font-medium text-slate-500">{message}</p>
    </div>
  );
}

// ---------- Main Dashboard ----------

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getDashboard()
      .then((data) => {
        if (active) {
          setDashboard(data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load dashboard. Please try again."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 pb-4">
        <div className="h-64 animate-pulse rounded-3xl bg-[#0B1F44]/15" />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl border border-sky-100 bg-white p-5" />
          <div className="h-80 animate-pulse rounded-2xl border border-sky-100 bg-white p-5" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border border-sky-100 bg-white p-6 text-center shadow-sm">
        <div className="rounded-full bg-rose-50 p-4 text-rose-600 ring-1 ring-rose-100">
          <Activity size={28} />
        </div>

        <h2 className="text-lg font-bold text-slate-900">
          Something went wrong
        </h2>

        <p className="max-w-md text-sm text-slate-500">{error}</p>

        <button
          onClick={fetchDashboard}
          className="mt-1 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98]"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (!dashboard?.stats) return null;

  const {
    stats,
    recent_payments = [],
    recent_allocations = [],
  } = dashboard;

  // ---------- Stats ----------

  const statCards = [
    {
      title: "Total Rooms",
      value: formatNumber(stats.total_rooms),
      subtitle: "Registered rooms",
      icon: BedDouble,
      color: {
        bg: "bg-blue-500",
        dot: "bg-blue-500",
        icon: "bg-blue-50 text-blue-600 ring-blue-100",
        bar: "bg-gradient-to-r from-blue-500 to-sky-400",
      },
    },
    {
      title: "Occupied",
      value: formatNumber(stats.occupied_rooms),
      subtitle: "Currently occupied",
      icon: Users,
      color: {
        bg: "bg-emerald-500",
        dot: "bg-emerald-500",
        icon: "bg-emerald-50 text-emerald-600 ring-emerald-100",
        bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
      },
    },
    {
      title: "Vacant",
      value: formatNumber(stats.vacant_rooms),
      subtitle: "Ready for tenants",
      icon: DoorOpen,
      color: {
        bg: "bg-sky-500",
        dot: "bg-sky-500",
        icon: "bg-sky-50 text-sky-600 ring-sky-100",
        bar: "bg-gradient-to-r from-sky-500 to-cyan-400",
      },
    },
    {
      title: "Maintenance",
      value: formatNumber(stats.maintenance_rooms),
      subtitle: "Under service",
      icon: Wrench,
      color: {
        bg: "bg-amber-500",
        dot: "bg-amber-500",
        icon: "bg-amber-50 text-amber-600 ring-amber-100",
        bar: "bg-gradient-to-r from-amber-500 to-orange-400",
      },
    },
    {
      title: "Active Tenants",
      value: formatNumber(stats.active_tenants),
      subtitle: "Currently staying",
      icon: Users,
      color: {
        bg: "bg-indigo-500",
        dot: "bg-indigo-500",
        icon: "bg-indigo-50 text-indigo-600 ring-indigo-100",
        bar: "bg-gradient-to-r from-indigo-500 to-blue-400",
      },
    },
    {
      title: "Collected",
      value: currency(stats.total_collected),
      subtitle: "Payments received",
      icon: Wallet,
      color: {
        bg: "bg-teal-500",
        dot: "bg-teal-500",
        icon: "bg-teal-50 text-teal-600 ring-teal-100",
        bar: "bg-gradient-to-r from-teal-500 to-emerald-400",
      },
    },
    {
      title: "Pending Dues",
      value: currency(stats.pending_amount),
      subtitle: "Outstanding amount",
      icon: Clock,
      color: {
        bg: "bg-rose-500",
        dot: "bg-rose-500",
        icon: "bg-rose-50 text-rose-600 ring-rose-100",
        bar: "bg-gradient-to-r from-rose-500 to-pink-400",
      },
    },
    {
      title: "Electricity",
      value: `${formatNumber(stats.total_electricity_units)} kWh`,
      subtitle: "Total recorded usage",
      icon: Zap,
      color: {
        bg: "bg-cyan-500",
        dot: "bg-cyan-500",
        icon: "bg-cyan-50 text-cyan-600 ring-cyan-100",
        bar: "bg-gradient-to-r from-cyan-500 to-sky-400",
      },
    },
  ];

  // ---------- Chart Data ----------

  const roomData = [
    { name: "Occupied", value: stats.occupied_rooms },
    { name: "Vacant", value: stats.vacant_rooms },
    { name: "Maintenance", value: stats.maintenance_rooms },
  ];

  const occupancyColors = ["#10b981", "#2563eb", "#f59e0b"];

  const financialData = [
    {
      name: "Collected",
      amount: Number(stats.total_collected || 0),
    },
    {
      name: "Pending",
      amount: Number(stats.pending_amount || 0),
    },
  ];

  const occupancyPercentage =
    stats.total_rooms > 0
      ? Math.round((stats.occupied_rooms / stats.total_rooms) * 100)
      : 0;

  const quickActions = [
    { label: "Rooms", to: "/rooms", icon: DoorOpen },
    { label: "Allocations", to: "/allocations", icon: ClipboardList },
    { label: "Invoices", to: "/invoices", icon: FileText },
    { label: "Payments", to: "/payments", icon: CreditCard },
  ];

  // ---------- UI ----------

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 pb-4"
    >
      {/* 3D Live Property Twin Hero */}
      <motion.section
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl border border-blue-900/20 bg-gradient-to-br from-[#081736] via-[#0E2759] to-[#163B82] p-5 text-white shadow-[0_18px_45px_-15px_rgba(15,23,42,0.45)] sm:p-7"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-blue-500/25 blur-3xl" />

        <div className="relative z-10 grid items-center gap-6 lg:grid-cols-12">
          {/* Left Overview & Actions */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                <Sparkles size={13} />
                Live Property Command Center
              </span>

              <button
                onClick={fetchDashboard}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-[0.98]"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Your building at{" "}
              <span className="text-cyan-300">{occupancyPercentage}%</span>{" "}
              occupancy
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-sky-100/80">
              Interact with your 3D property twin on the right—window lights
              automatically mirror your live occupied, vacant, and maintenance
              rooms.
            </p>

            {/* Occupancy progress bar */}
            <div className="mt-5 max-w-md">
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-sky-200">
                <span>
                  {stats.occupied_rooms} of {stats.total_rooms} rooms occupied
                </span>
                <span>{stats.vacant_rooms} available</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 transition-all duration-700"
                  style={{ width: `${occupancyPercentage}%` }}
                />
              </div>
            </div>

            {/* Quick action pills */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-cyan-300/40 hover:bg-white/20 sm:text-sm"
                  >
                    <Icon size={15} className="text-cyan-300" />
                    {action.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Live 3D Building */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#06132E]/65 backdrop-blur-md">
              <PropertyBuilding3D
                occupiedRooms={stats.occupied_rooms}
                vacantRooms={stats.vacant_rooms}
                maintenanceRooms={stats.maintenance_rooms}
                totalRooms={stats.total_rooms}
                heightClass="h-[225px] sm:h-[260px]"
                badgeText="Live 3D Property Twin"
              />
            </div>
          </div>
        </div>
      </motion.section>

      {/* Stat Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        {statCards.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </motion.div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Financial Overview */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col justify-between rounded-2xl border border-sky-100/90 bg-white p-5 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)] sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Financial Overview
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Collected vs pending rent &amp; dues
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 ring-1 ring-blue-100">
              <TrendingUp size={20} />
            </div>
          </div>

          <div className="h-56 w-full sm:h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={financialData}
                margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="financialGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#2563eb"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="#38bdf8"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12, fontWeight: 500 }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickFormatter={(value) =>
                    value >= 1000 ? `₹${value / 1000}k` : `₹${value}`
                  }
                />

                <Tooltip
                  formatter={(value) => currency(value)}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #bae6fd",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#0f172a",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fill="url(#financialGradient)"
                  animationDuration={1100}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <ArrowUpRight size={15} />
                Collected
              </div>
              <p className="mt-1 truncate text-sm font-extrabold text-slate-900 sm:text-base">
                {currency(stats.total_collected)}
              </p>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                <ArrowDownRight size={15} />
                Pending
              </div>
              <p className="mt-1 truncate text-sm font-extrabold text-slate-900 sm:text-base">
                {currency(stats.pending_amount)}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Room Occupancy */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col justify-between rounded-2xl border border-sky-100/90 bg-white p-5 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)] sm:p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Room Occupancy
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Current room status distribution
              </p>
            </div>

            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600 ring-1 ring-sky-100">
              <BedDouble size={20} />
            </div>
          </div>

          <div className="relative my-3 h-56">
            {stats.total_rooms === 0 ? (
              <EmptyState message="No rooms registered yet." />
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roomData.filter((item) => item.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={88}
                      paddingAngle={4}
                      animationDuration={950}
                    >
                      {roomData
                        .filter((item) => item.value > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={
                              occupancyColors[
                                roomData.findIndex(
                                  (item) => item.name === entry.name
                                )
                              ]
                            }
                          />
                        ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderRadius: "12px",
                        border: "1px solid #bae6fd",
                        boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                        fontSize: "13px",
                        fontWeight: 600,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {occupancyPercentage}%
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Occupied
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-sky-100/80 bg-sky-50/40 p-3">
            {roomData.map((room, index) => (
              <div key={room.name} className="text-center">
                <div className="mx-auto mb-1 flex items-center justify-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: occupancyColors[index] }}
                  />
                  <span className="text-xs font-medium text-slate-600">
                    {room.name}
                  </span>
                </div>

                <p className="text-base font-extrabold text-slate-900">
                  {room.value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Recent Payments */}
        <motion.div
          variants={itemVariants}
          className="overflow-hidden rounded-2xl border border-sky-100/90 bg-white shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)]"
        >
          <div className="flex items-center justify-between border-b border-sky-100/80 bg-sky-50/30 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Payments
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Latest 5 transactions
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-2 text-blue-600 ring-1 ring-blue-100">
              <CreditCard size={19} />
            </div>
          </div>

          {recent_payments.length === 0 ? (
            <EmptyState message="No payments recorded yet." />
          ) : (
            <>
              {/* Mobile card list */}
              <div className="divide-y divide-slate-100 sm:hidden">
                {recent_payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 ring-1 ring-emerald-100">
                        <Receipt size={15} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold capitalize text-slate-800">
                          {payment.payment_method.replaceAll("_", " ")}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(payment.paid_at)}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-emerald-600">
                      {currency(payment.amount)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Payment</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {recent_payments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="transition-colors hover:bg-sky-50/50"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 ring-1 ring-emerald-100">
                              <Receipt size={15} />
                            </div>

                            <span className="text-sm font-semibold text-slate-800">
                              Payment
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                            {payment.payment_method.replaceAll("_", " ")}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-sm text-slate-500">
                          {formatDate(payment.paid_at)}
                        </td>

                        <td className="px-5 py-3.5 text-right text-sm font-bold text-emerald-600">
                          {currency(payment.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </motion.div>

        {/* Recent Allocations */}
        <motion.div
          variants={itemVariants}
          className="overflow-hidden rounded-2xl border border-sky-100/90 bg-white shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)]"
        >
          <div className="flex items-center justify-between border-b border-sky-100/80 bg-sky-50/30 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Allocations
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Latest 5 room allocations
              </p>
            </div>

            <div className="rounded-xl bg-sky-50 p-2 text-sky-600 ring-1 ring-sky-100">
              <CalendarDays size={19} />
            </div>
          </div>

          {recent_allocations.length === 0 ? (
            <EmptyState message="No allocations recorded yet." />
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_allocations.map((allocation, index) => (
                <motion.div
                  key={allocation.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.06 }}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-sky-50/50 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-sm font-bold text-white shadow-sm shadow-blue-500/20">
                      {allocation.tenant_name?.charAt(0)?.toUpperCase() || "T"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {allocation.tenant_name}
                      </p>

                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <BedDouble size={13} className="text-blue-500" />
                        {allocation.room_name}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-slate-700">
                      {formatDate(allocation.start_date)}
                    </p>

                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Footer note */}
      <motion.div
        variants={itemVariants}
        className="flex items-center gap-2.5 rounded-xl border border-sky-200/70 bg-sky-50/80 px-4 py-3 text-xs font-medium text-blue-800"
      >
        <Activity size={15} className="shrink-0 text-blue-600" />
        Dashboard information is based on your latest recorded rental data.
      </motion.div>
    </motion.div>
  );
}
