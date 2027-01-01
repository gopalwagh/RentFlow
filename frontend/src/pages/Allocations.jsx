
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Search,
  Users,
  DoorOpen,
  CalendarDays,
  IndianRupee,
  Eye,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  getAllocations,
  createAllocation,
  getAllocation,
  moveOutTenant,
} from "../api.js";

import { getRooms } from "../api.js";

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

const getError = (error) =>
  error.response?.data?.message ||
  error.response?.data?.detail ||
  error.message ||
  "Something went wrong";

const initialForm = {
  room_id: "",
  name: "",
  phone: "",
  email: "",
  number_of_members: 1,
  start_date: new Date().toISOString().slice(0, 10),
  initial_meter_reading: 0,
  electricity_rate: "",
};

export default function Allocations() {
  const [allocations, setAllocations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    total_pages: 0,
  });

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showMoveOut, setShowMoveOut] = useState(null);
  const [selectedAllocation, setSelectedAllocation] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [moveOutForm, setMoveOutForm] = useState({
    end_date: new Date().toISOString().slice(0, 10),
    final_meter_reading: "",
  });

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllocations(page, 9);

      setAllocations(data.items || []);
      setPagination({
        page: data.page,
        total: data.total,
        total_pages: data.total_pages,
      });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  const fetchRooms = useCallback(async () => {
    try {
      const data = await getRooms(1, 100);
      setRooms(data || []);
    } catch (err) {
      console.error("Failed to fetch rooms:", err);
    }
  }, []);

  useEffect(() => {
    fetchAllocations();
  }, [fetchAllocations]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const roomMap = Object.fromEntries(
    rooms.map((room) => [room.id, room])
  );

  const availableRooms = rooms.filter(
    (room) => room.status === "available"
  );

  const filteredAllocations = allocations.filter((allocation) => {
    const tenantName = allocation.tenant?.name || "";
    const roomName = roomMap[allocation.room_id]?.name || "";

    const matchesSearch =
      tenantName.toLowerCase().includes(search.toLowerCase()) ||
      roomName.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" || allocation.status === filter;

    return matchesSearch && matchesFilter;
  });

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    try {
      setActionLoading(true);

      const payload = {
        room_id: form.room_id,
        tenant: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
        },
        number_of_members: Number(form.number_of_members),
        start_date: form.start_date,
        initial_meter_reading: Number(form.initial_meter_reading),
        electricity_rate: form.electricity_rate,
      };

      await createAllocation(payload);

      setShowCreate(false);
      setForm(initialForm);
      setPage(1);
      notify("Tenant allocated successfully!");

      if (page === 1) {
        await fetchAllocations();
      }

      await fetchRooms();
    } catch (err) {
      notify(getError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleView = async (allocationId) => {
    try {
      setActionLoading(true);
      const data = await getAllocation(allocationId);
      setSelectedAllocation(data);
    } catch (err) {
      notify(getError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleMoveOut = async (event) => {
    event.preventDefault();

    if (!showMoveOut) return;

    try {
      setActionLoading(true);

      const result = await moveOutTenant(showMoveOut.id, {
        end_date: moveOutForm.end_date,
        final_meter_reading: Number(
          moveOutForm.final_meter_reading
        ),
      });

      setShowMoveOut(null);
      setMoveOutForm({
        end_date: new Date().toISOString().slice(0, 10),
        final_meter_reading: "",
      });

      setSelectedAllocation(null);
      notify(
        result.final_invoice
          ? "Move-out completed. Final invoice generated."
          : "Move-out completed successfully."
      );

      await fetchAllocations();
      await fetchRooms();
    } catch (err) {
      notify(getError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const activeCount = allocations.filter(
    (item) => item.status === "active"
  ).length;

  const completedCount = allocations.filter(
    (item) => item.status !== "active"
  ).length;

  return (
    <div className="space-y-6 pb-6">
      {/* Header */}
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
              Allocations
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Manage tenant room allocations and move-outs.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98] sm:self-auto"
        >
          <Plus size={18} />
          New Allocation
        </button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Allocations"
          value={pagination.total}
          icon={<Users />}
        />
        <StatCard
          title="Active on this page"
          value={activeCount}
          icon={<DoorOpen />}
        />
        <StatCard
          title="Completed on this page"
          value={completedCount}
          icon={<CalendarDays />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-100/90 bg-white p-4 shadow-2xs sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tenant or room..."
            className="input pl-10"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input sm:w-44"
        >
          <option value="all">All Allocations</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>

        <button
          onClick={fetchAllocations}
          className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-sky-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
          <button onClick={fetchAllocations} className="font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* Allocation list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Tenant Allocations
          </h2>
        </div>

        {loading ? (
          <div className="space-y-4 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredAllocations.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-semibold text-slate-800">
              No allocations found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Create a new allocation or change your filters.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            <AnimatePresence>
              {filteredAllocations.map((allocation) => {
                const room = roomMap[allocation.room_id];
                const active = allocation.status === "active";

                return (
                  <motion.div
                    key={allocation.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                        <Users size={22} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {allocation.tenant?.name || "Unknown tenant"}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {room?.name || "Room details unavailable"}
                          {" · "}
                          {allocation.number_of_members} members
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Started {formatDate(allocation.start_date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {allocation.status}
                      </span>

                      <span className="text-sm font-semibold text-slate-800">
                        {currency(allocation.rent_snapshot)}
                        <span className="font-normal text-slate-400">
                          /month
                        </span>
                      </span>

                      <button
                        onClick={() => handleView(allocation.id)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                        title="View details"
                      >
                        <Eye size={18} />
                      </button>

                      {active && (
                        <button
                          onClick={() => setShowMoveOut(allocation)}
                          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                        >
                          <LogOut size={16} />
                          Move out
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.total_pages > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.total_pages}
              {" · "}
              {pagination.total} allocations
            </p>

            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Allocation Modal */}
      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Allocation"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Available Room">
            <select
              required
              value={form.room_id}
              onChange={(e) => updateForm("room_id", e.target.value)}
              className="input"
            >
              <option value="">Select room</option>
              {availableRooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} · {currency(room.monthly_rent)} · Capacity {room.capacity}
                </option>
              ))}
            </select>
          </Field>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-3 font-semibold text-slate-800">
              Tenant Details
            </h3>

            <div className="space-y-3">
              <Field label="Full Name">
                <input
                  required
                  value={form.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                  className="input"
                  placeholder="Tenant name"
                />
              </Field>

              <Field label="Phone">
                <input
                  required
                  value={form.phone}
                  onChange={(e) => updateForm("phone", e.target.value)}
                  className="input"
                  placeholder="Phone number"
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateForm("email", e.target.value)}
                  className="input"
                  placeholder="Email address"
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Number of Members">
              <input
                type="number"
                min="1"
                required
                value={form.number_of_members}
                onChange={(e) =>
                  updateForm("number_of_members", e.target.value)
                }
                className="input"
              />
            </Field>

            <Field label="Start Date">
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => updateForm("start_date", e.target.value)}
                className="input"
              />
            </Field>

            <Field label="Initial Meter Reading">
              <input
                type="number"
                min="0"
                required
                value={form.initial_meter_reading}
                onChange={(e) =>
                  updateForm("initial_meter_reading", e.target.value)
                }
                className="input"
              />
            </Field>

            <Field label="Electricity Rate">
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.electricity_rate}
                onChange={(e) =>
                  updateForm("electricity_rate", e.target.value)
                }
                className="input"
                placeholder="₹ per unit"
              />
            </Field>

          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <SubmitButton loading={actionLoading}>
              Create Allocation
            </SubmitButton>
          </div>
        </form>
      </Modal>

      {/* Move Out Modal */}
      <Modal
        open={!!showMoveOut}
        onClose={() => setShowMoveOut(null)}
        title="Move Out Tenant"
      >
        <form onSubmit={handleMoveOut} className="space-y-4">
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            This will end the tenant allocation and may generate a final invoice.
            Please verify the final meter reading.
          </div>

          <Field label="End Date">
            <input
              type="date"
              required
              min={showMoveOut?.start_date}
              value={moveOutForm.end_date}
              onChange={(e) =>
                setMoveOutForm((prev) => ({
                  ...prev,
                  end_date: e.target.value,
                }))
              }
              className="input"
            />
          </Field>

          <Field label="Final Meter Reading">
            <input
              type="number"
              min={showMoveOut?.initial_meter_reading ?? 0}
              required
              value={moveOutForm.final_meter_reading}
              onChange={(e) =>
                setMoveOutForm((prev) => ({
                  ...prev,
                  final_meter_reading: e.target.value,
                }))
              }
              className="input"
            />
          </Field>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowMoveOut(null)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <SubmitButton loading={actionLoading}>
              Confirm Move Out
            </SubmitButton>
          </div>
        </form>
      </Modal>

      {/* Allocation Details Modal */}
      <Modal
        open={!!selectedAllocation}
        onClose={() => setSelectedAllocation(null)}
        title="Allocation Details"
      >
        {selectedAllocation && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <Detail
                label="Tenant"
                value={selectedAllocation.tenant?.name}
              />
              <Detail
                label="Phone"
                value={selectedAllocation.tenant?.phone}
              />
              <Detail
                label="Room"
                value={roomMap[selectedAllocation.room_id]?.name || "—"}
              />
              <Detail
                label="Members"
                value={selectedAllocation.number_of_members}
              />
              <Detail
                label="Monthly Rent"
                value={currency(selectedAllocation.rent_snapshot)}
              />
              <Detail
                label="Start Date"
                value={formatDate(selectedAllocation.start_date)}
              />
              <Detail
                label="End Date"
                value={formatDate(selectedAllocation.end_date)}
              />
              <Detail
                label="Initial Meter"
                value={selectedAllocation.initial_meter_reading}
              />
              <Detail
                label="Final Meter"
                value={selectedAllocation.final_meter_reading ?? "—"}
              />
            </div>

            <div>
              <h3 className="mb-3 font-semibold text-slate-900">
                Invoice History
              </h3>

              {selectedAllocation.invoices?.length ? (
                <div className="space-y-2">
                  {selectedAllocation.invoices.map((invoice, index) => (
                    <div
                      key={invoice.id || index}
                      className="rounded-xl border border-slate-200 p-3 text-sm"
                    >
                      <p className="font-medium text-slate-800">
                        Invoice {invoice.invoice_number || invoice.id || index + 1}
                      </p>
                      <p className="mt-1 text-slate-500">
                        {invoice.status || "Invoice record"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No invoices found for this allocation.
                </p>
              )}
            </div>

            {selectedAllocation.status === "active" && (
              <button
                onClick={() => {
                  setShowMoveOut(selectedAllocation);
                  setSelectedAllocation(null);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-600 hover:bg-red-100"
              >
                <LogOut size={17} />
                Move Out Tenant
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-[100] max-w-sm rounded-xl bg-slate-900 px-5 py-3 text-sm text-white shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-sky-100/90 bg-white p-5 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)]">
      <div className="rounded-xl bg-blue-50 p-3 text-blue-600 ring-1 ring-blue-100">
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value ?? "—"}
      </p>
    </div>
  );
}

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>
              <button
                onClick={onClose}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
