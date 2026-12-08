import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BedDouble,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Users,
  IndianRupee,
  Wrench,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import {
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../api.js";

// ---------- Helpers ----------

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.detail ||
  "Something went wrong. Please try again.";

const emptyForm = {
  name: "",
  monthly_rent: "",
  capacity: "",
  status: "available",
};

// ---------- Small Components ----------

function StatusBadge({ status }) {
  const isAvailable = status === "available";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
        isAvailable
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
          : "bg-amber-50 text-amber-700 ring-amber-200/80"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isAvailable ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
      {isAvailable ? "Available" : "Maintenance"}
    </span>
  );
}

function RoomSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <div className="flex justify-between">
        <div className="h-12 w-12 rounded-xl bg-sky-100/80" />
        <div className="h-6 w-24 rounded-full bg-sky-100/80" />
      </div>
      <div className="mt-5 h-5 w-32 rounded-md bg-slate-200/80" />
      <div className="mt-2.5 h-3 w-20 rounded bg-slate-100" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="h-16 rounded-xl bg-sky-50/80" />
        <div className="h-16 rounded-xl bg-sky-50/80" />
      </div>
      <div className="mt-5 h-10 rounded-xl bg-slate-100" />
    </div>
  );
}

function EmptyState({ search, onAdd }) {
  return (
    <div className="col-span-full flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-sky-200 bg-sky-50/30 px-5 text-center">
      <div className="rounded-2xl bg-blue-50 p-4 text-blue-600 ring-1 ring-blue-100">
        <BedDouble size={30} />
      </div>

      <h3 className="mt-4 text-lg font-bold text-slate-900">
        {search ? "No matching rooms" : "No rooms added yet"}
      </h3>

      <p className="mt-1.5 max-w-sm text-sm text-slate-500">
        {search
          ? "Try changing your search keyword or status filter."
          : "Add your first room to start managing rent, capacity, and availability."}
      </p>

      {!search && (
        <button
          onClick={onAdd}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98]"
        >
          <Plus size={17} />
          Add Room
        </button>
      )}
    </div>
  );
}

// ---------- Room Modal ----------

function RoomModal({ room, onClose, onSave, saving }) {
  const isEditing = Boolean(room);

  const [form, setForm] = useState(
    room
      ? {
          name: room.name,
          monthly_rent: String(room.monthly_rent),
          capacity: String(room.capacity),
          status: room.status,
        }
      : emptyForm
  );

  const [formError, setFormError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const rent = Number(form.monthly_rent);
    const capacity = Number(form.capacity);

    if (!form.name.trim()) {
      setFormError("Room name is required.");
      return;
    }

    if (!Number.isFinite(rent) || rent <= 0) {
      setFormError("Monthly rent must be greater than zero.");
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      setFormError("Capacity must be at least 1.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      monthly_rent: form.monthly_rent,
      capacity,
    };

    if (isEditing) {
      payload.status = form.status;
    }

    try {
      await onSave(payload);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-sky-100 bg-sky-50/40 px-6 py-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? "Edit Room" : "Add New Room"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEditing
                  ? "Update room rent, capacity, or status."
                  : "Enter the details for your new room."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-100/70 hover:text-slate-700 disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Room Name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                maxLength={100}
                placeholder="e.g. Room 101"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Monthly Rent (₹)
                </label>
                <input
                  type="number"
                  name="monthly_rent"
                  value={form.monthly_rent}
                  onChange={handleChange}
                  min="0.01"
                  step="0.01"
                  placeholder="5000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Capacity
                </label>
                <input
                  type="number"
                  name="capacity"
                  value={form.capacity}
                  onChange={handleChange}
                  min="1"
                  step="1"
                  placeholder="2"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {isEditing && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Room Status
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10"
                >
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            )}

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <RefreshCw size={15} className="animate-spin" />}
                {saving
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Room"}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ---------- Delete Confirmation ----------

function DeleteModal({ room, onClose, onConfirm, deleting }) {
  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          className="w-full max-w-md rounded-2xl border border-sky-100 bg-white p-6 shadow-2xl"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <Trash2 size={22} />
          </div>

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Delete {room.name}?
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Are you sure you want to delete this room? Rooms with allocation
            history cannot be deleted.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              onClick={onClose}
              disabled={deleting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={onConfirm}
              disabled={deleting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 disabled:opacity-60"
            >
              {deleting && <RefreshCw size={15} className="animate-spin" />}
              Delete Room
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ---------- Main Page ----------

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [deletingRoom, setDeletingRoom] = useState(null);

  const limit = 9;

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getRooms(page, limit);
      setRooms(data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rooms.filter((room) => {
      const matchesSearch = room.name
        .toLowerCase()
        .includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || room.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [rooms, search, statusFilter]);

  const openCreateModal = () => {
    setEditingRoom(null);
    setModalOpen(true);
  };

  const openEditModal = (room) => {
    setEditingRoom(room);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    try {
      setSaving(true);

      if (editingRoom) {
        await updateRoom(editingRoom.id, payload);
        setNotice("Room updated successfully.");
      } else {
        await createRoom(payload);
        setNotice("Room created successfully.");
      }

      setModalOpen(false);
      setEditingRoom(null);

      await fetchRooms();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingRoom) return;

    try {
      setDeleting(true);
      setError("");

      await deleteRoom(deletingRoom.id);

      setNotice("Room deleted successfully.");
      setDeletingRoom(null);

      if (rooms.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await fetchRooms();
      }
    } catch (err) {
      setError(getErrorMessage(err));
      setDeletingRoom(null);
    } finally {
      setDeleting(false);
    }
  };

  const goNext = () => {
    if (rooms.length === limit) {
      setPage((previous) => previous + 1);
      setSearch("");
      setStatusFilter("all");
    }
  };

  const goPrevious = () => {
    setPage((previous) => Math.max(1, previous - 1));
    setSearch("");
    setStatusFilter("all");
  };

  useEffect(() => {
    if (!notice) return;

    const timeout = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const availableCount = rooms.filter(
    (room) => room.status === "available"
  ).length;

  const maintenanceCount = rooms.filter(
    (room) => room.status === "maintenance"
  ).length;

  const summaryCards = [
    {
      title: "Rooms on this page",
      value: rooms.length,
      icon: BedDouble,
      iconStyle: "bg-blue-50 text-blue-600 ring-blue-100",
      dotStyle: "bg-blue-500",
    },
    {
      title: "Available",
      value: availableCount,
      icon: CheckCircle2,
      iconStyle: "bg-emerald-50 text-emerald-600 ring-emerald-100",
      dotStyle: "bg-emerald-500",
    },
    {
      title: "Maintenance",
      value: maintenanceCount,
      icon: Wrench,
      iconStyle: "bg-amber-50 text-amber-600 ring-amber-100",
      dotStyle: "bg-amber-500",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-sky-100 bg-gradient-to-r from-white via-sky-50/70 to-blue-50/60 p-5 shadow-[0_2px_10px_-3px_rgba(37,99,235,0.06)] sm:flex-row sm:items-center sm:px-6"
      >
        <div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-blue-600 p-2 text-white shadow-sm shadow-blue-600/25">
              <BedDouble size={20} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Rooms
            </h1>
          </div>

          <p className="mt-1.5 text-sm text-slate-500">
            Manage your property rooms, monthly rent, and availability.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={fetchRooms}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-xs transition hover:border-blue-300 hover:bg-sky-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98]"
          >
            <Plus size={17} />
            Add Room
          </button>
        </div>
      </motion.div>

      {/* Toast Notice */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-xs"
          >
            <CheckCircle2 size={17} className="shrink-0" />
            <span>{notice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Alert */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <div className="flex items-start gap-2">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>

          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 text-rose-500 transition hover:bg-rose-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.07 } },
        }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {summaryCards.map((item) => (
          <motion.div
            key={item.title}
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: { opacity: 1, y: 0 },
            }}
            className="flex items-center justify-between rounded-2xl border border-sky-100/90 bg-white p-5 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)] transition hover:border-blue-200"
          >
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span className={`h-1.5 w-1.5 rounded-full ${item.dotStyle}`} />
                {item.title}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {item.value}
              </p>
            </div>

            <div className={`rounded-xl p-3 ring-1 ring-inset ${item.iconStyle}`}>
              <item.icon size={21} />
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-100/90 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(14,116,244,0.05)] sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search room name..."
            className="w-full rounded-xl border border-sky-100 bg-sky-50/40 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-xl border border-sky-100 bg-sky-50/40 px-4 py-2.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-3 focus:ring-blue-500/10 sm:w-48"
        >
          <option value="all">All statuses</option>
          <option value="available">Available</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </div>

      {/* Room Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Your Rooms</h2>

          <span className="rounded-full border border-sky-200/80 bg-sky-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
            Page {page}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <RoomSkeleton key={index} />
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <EmptyState
            search={Boolean(search || statusFilter !== "all")}
            onAdd={openCreateModal}
          />
        ) : (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.05 } },
            }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            {filteredRooms.map((room) => (
              <motion.div
                key={room.id}
                variants={{
                  hidden: { opacity: 0, y: 14 },
                  visible: { opacity: 1, y: 0 },
                }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-100/90 bg-white shadow-[0_2px_12px_-3px_rgba(14,116,244,0.07)] transition-all duration-300 hover:border-blue-300 hover:shadow-[0_12px_24px_-8px_rgba(37,99,235,0.16)]"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 transition-transform duration-300 group-hover:scale-105">
                      <BedDouble size={22} />
                    </div>

                    <StatusBadge status={room.status} />
                  </div>

                  <h3 className="mt-4 truncate text-lg font-extrabold text-slate-900">
                    {room.name}
                  </h3>

                  <p className="mt-0.5 font-mono text-[11px] font-medium text-slate-400">
                    ID: {String(room.id).slice(0, 8)}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-sky-100/80 bg-sky-50/45 p-3">
                      <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
                        <IndianRupee size={13} className="text-blue-600" />
                        Monthly Rent
                      </div>

                      <p className="mt-1.5 truncate text-sm font-extrabold text-slate-900 sm:text-base">
                        {currency(room.monthly_rent)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-sky-100/80 bg-sky-50/45 p-3">
                      <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Users size={13} className="text-blue-600" />
                        Capacity
                      </div>

                      <p className="mt-1.5 text-sm font-extrabold text-slate-900 sm:text-base">
                        {room.capacity}{" "}
                        <span className="text-xs font-medium text-slate-500">
                          {room.capacity === 1 ? "person" : "people"}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-sky-100/80 bg-sky-50/35 px-5 py-3">
                  <span className="text-xs font-medium text-slate-500">
                    Room actions
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(room)}
                      title="Edit room"
                      className="rounded-lg border border-transparent p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      onClick={() => setDeletingRoom(room)}
                      title="Delete room"
                      className="rounded-lg border border-transparent p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-sky-100/90 bg-white px-5 py-3.5 shadow-2xs sm:flex-row">
        <p className="text-xs font-medium text-slate-500">
          Showing{" "}
          <span className="font-bold text-slate-800">
            {filteredRooms.length}
          </span>{" "}
          room(s) on page {page}
        </p>

        <div className="flex gap-2">
          <button
            onClick={goPrevious}
            disabled={page === 1 || loading}
            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:opacity-50"
          >
            <ChevronLeft size={15} />
            Previous
          </button>

          <button
            onClick={goNext}
            disabled={rooms.length < limit || loading}
            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:opacity-50"
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Modals */}
      {modalOpen && (
        <RoomModal
          room={editingRoom}
          onClose={() => {
            setModalOpen(false);
            setEditingRoom(null);
          }}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {deletingRoom && (
        <DeleteModal
          room={deletingRoom}
          onClose={() => setDeletingRoom(null)}
          onConfirm={handleDelete}
          deleting={deleting}
        />
      )}
    </div>
  );
}

