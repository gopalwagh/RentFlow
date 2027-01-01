import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Users,
  Search,
  RefreshCw,
  Phone,
  Mail,
  BedDouble,
  CalendarDays,
  Plus,
  CheckCircle2,
  History,
  AlertCircle,
} from "lucide-react";

import { getAllocations, getRooms } from "../api.js";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const getError = (err) =>
  err.response?.data?.message ||
  err.response?.data?.detail ||
  err.message ||
  "Unable to load tenants.";

export default function Tenants() {
  const [allocations, setAllocations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadTenants = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [allocData, roomData] = await Promise.all([
        getAllocations(1, 100),
        getRooms(1, 100),
      ]);

      setAllocations(allocData?.items || []);
      setRooms(Array.isArray(roomData) ? roomData : roomData?.items || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getAllocations(1, 100), getRooms(1, 100)])
      .then(([allocData, roomData]) => {
        if (!active) return;
        setAllocations(allocData?.items || []);
        setRooms(Array.isArray(roomData) ? roomData : roomData?.items || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(getError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const roomMap = useMemo(
    () => Object.fromEntries(rooms.map((r) => [r.id, r])),
    [rooms]
  );

  const tenantRows = useMemo(() => {
    return allocations.map((alloc) => ({
      id: alloc.id,
      name: alloc.tenant?.name || "Unnamed Tenant",
      phone: alloc.tenant?.phone || "",
      email: alloc.tenant?.email || "",
      roomName: roomMap[alloc.room_id]?.name || "Room",
      members: alloc.number_of_members || 1,
      rent: alloc.rent_snapshot,
      startDate: alloc.start_date,
      endDate: alloc.end_date,
      status: alloc.status || "active",
    }));
  }, [allocations, roomMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenantRows.filter((t) => {
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.roomName.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [tenantRows, search, statusFilter]);

  const activeCount = tenantRows.filter((t) => t.status === "active").length;
  const pastCount = tenantRows.filter((t) => t.status !== "active").length;

  return (
    <div className="space-y-6 pb-6">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-sky-100 bg-gradient-to-r from-white via-sky-50/70 to-blue-50/60 p-5 shadow-[0_2px_10px_-3px_rgba(37,99,235,0.06)] sm:flex-row sm:items-center sm:px-6"
      >
        <div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-blue-600 p-2 text-white shadow-sm shadow-blue-600/25">
              <Users size={20} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Tenants
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            View active residents, contact details, and room history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={loadTenants}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-xs transition hover:border-blue-300 hover:bg-sky-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <Link
            to="/allocations"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <Plus size={17} />
            Allocate Tenant
          </Link>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-sky-100/90 bg-white p-4 shadow-2xs sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            Total
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {tenantRows.length}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-100/90 bg-white p-4 shadow-2xs sm:p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 sm:text-xs">
            <CheckCircle2 size={13} />
            Active
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-100/90 bg-white p-4 shadow-2xs sm:p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            <History size={13} />
            Moved Out
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {pastCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-100/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tenant name, phone, email, or room..."
            className="input pl-10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input sm:w-48"
        >
          <option value="all">All Tenants</option>
          <option value="active">Active</option>
          <option value="completed">Moved Out</option>
        </select>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
          <button onClick={loadTenants} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Tenant Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-sky-100 bg-white p-5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-sky-200 bg-sky-50/30 p-6 text-center">
          <div className="rounded-2xl bg-blue-50 p-4 text-blue-600 ring-1 ring-blue-100">
            <Users size={28} />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No tenants found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Allocate a tenant to a room to see them listed here.
          </p>
          <Link
            to="/allocations"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus size={16} />
            Go to Allocations
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tenant) => {
            const isActive = tenant.status === "active";
            return (
              <motion.div
                key={tenant.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between rounded-2xl border border-sky-100/90 bg-white p-5 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)] transition hover:border-blue-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-base font-bold text-white shadow-sm shadow-blue-500/20">
                        {tenant.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-slate-900">
                          {tenant.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <BedDouble size={13} className="text-blue-500" />
                          {tenant.roomName} · {tenant.members}{" "}
                          {tenant.members === 1 ? "member" : "members"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isActive ? "Active" : "Moved Out"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 rounded-xl border border-sky-100/80 bg-sky-50/40 p-3 text-xs text-slate-600">
                    {tenant.phone && (
                      <a
                        href={`tel:${tenant.phone}`}
                        className="flex items-center gap-2 font-medium text-slate-700 hover:text-blue-600"
                      >
                        <Phone size={13} className="text-blue-500" />
                        {tenant.phone}
                      </a>
                    )}
                    {tenant.email && (
                      <a
                        href={`mailto:${tenant.email}`}
                        className="flex items-center gap-2 truncate font-medium text-slate-700 hover:text-blue-600"
                      >
                        <Mail size={13} className="shrink-0 text-blue-500" />
                        <span className="truncate">{tenant.email}</span>
                      </a>
                    )}
                    <div className="flex items-center gap-2 text-slate-500">
                      <CalendarDays size={13} className="text-blue-500" />
                      Since {formatDate(tenant.startDate)}
                      {tenant.endDate ? ` · Left ${formatDate(tenant.endDate)}` : ""}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500">Monthly Rent</span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {currency(tenant.rent)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
