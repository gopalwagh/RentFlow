
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Search,
  Receipt,
  IndianRupee,
  CalendarDays,
  Eye,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Loader2,
  AlertCircle,
  Zap,
  FileText,
} from "lucide-react";

import {
  getInvoices,
  createInvoice,
  getInvoice,
  getAllocation,
  getAllocations,
  getRooms,
} from "../api.js";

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

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    total_pages: 0,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Selected allocation's complete history
  const [allocationHistory, setAllocationHistory] = useState(null);
  const [readingLoading, setReadingLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [form, setForm] = useState({
    allocation_id: "",
    current_reading: "",
    other_charges: "0.00",
    due_date: "",
  });

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getInvoices(page, 10);

      setInvoices(data.items || []);
      setPagination({
        total: data.total,
        total_pages: data.total_pages,
      });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  const fetchSupportingData = useCallback(async () => {
    try {
      const [allocationData, roomData] = await Promise.all([
        getAllocations(1, 100),
        getRooms(1, 100),
      ]);

      setAllocations(allocationData.items || []);
      setRooms(roomData || []);
    } catch (err) {
      console.error("Supporting data error:", err);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  useEffect(() => {
    fetchSupportingData();
  }, [fetchSupportingData]);

  const roomMap = useMemo(
    () => Object.fromEntries(rooms.map((room) => [room.id, room])),
    [rooms]
  );

  const allocationMap = useMemo(
    () =>
      Object.fromEntries(
        allocations.map((allocation) => [
          allocation.id,
          allocation,
        ])
      ),
    [allocations]
  );

  const activeAllocations = allocations.filter(
    (allocation) => allocation.status === "active"
  );

  const selectedAllocation = activeAllocations.find(
    (allocation) => allocation.id === form.allocation_id
  );

  const selectedRoom = selectedAllocation
    ? roomMap[selectedAllocation.room_id]
    : null;

  // Find the latest invoice for the selected allocation.
  const latestInvoice = useMemo(() => {
    const historyInvoices = allocationHistory?.invoices || [];

    if (!historyInvoices.length) {
      return null;
    }

    return [...historyInvoices].sort((a, b) => {
      const dateDifference =
        new Date(b.billing_start).getTime() -
        new Date(a.billing_start).getTime();

      if (dateDifference !== 0) {
        return dateDifference;
      }

      return String(b.id).localeCompare(String(a.id));
    })[0];
  }, [allocationHistory]);

  // First invoice: initial reading.
  // Subsequent invoices: latest invoice's current reading.
  const previousReading = selectedAllocation
    ? Number(
        latestInvoice?.current_reading ??
          selectedAllocation.initial_meter_reading ??
          0
      )
    : 0;

  const currentReading = Number(form.current_reading || 0);

  const unitsConsumed =
    form.current_reading !== "" && selectedAllocation
      ? currentReading - previousReading
      : 0;

  const estimatedElectricity =
    selectedAllocation && unitsConsumed >= 0
      ? unitsConsumed *
        Number(selectedAllocation.electricity_rate || 0)
      : 0;

  const estimatedTotal =
    Number(selectedAllocation?.rent_snapshot || 0) +
    estimatedElectricity +
    Number(form.other_charges || 0);

  const filteredInvoices = invoices.filter((invoice) => {
    const allocation = allocationMap[invoice.allocation_id];
    const tenantName = allocation?.tenant?.name || "";
    const roomName = roomMap[allocation?.room_id]?.name || "";

    const matchesSearch =
      tenantName.toLowerCase().includes(search.toLowerCase()) ||
      roomName.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  };

  // Fetch complete allocation details whenever allocation changes.
  const handleAllocationChange = async (allocationId) => {
    setForm((prev) => ({
      ...prev,
      allocation_id: allocationId,
      current_reading: "",
    }));

    setAllocationHistory(null);
    setHistoryError("");

    if (!allocationId) {
      setReadingLoading(false);
      return;
    }

    try {
      setReadingLoading(true);

      const history = await getAllocation(allocationId);

      // Avoid displaying a response for a previously selected allocation.
      setAllocationHistory(history);
    } catch (err) {
      setHistoryError(getError(err));
      notify(`Could not load meter history: ${getError(err)}`);
    } finally {
      setReadingLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    if (!form.allocation_id) {
      notify("Please select an allocation.");
      return;
    }

    if (readingLoading) {
      notify("Please wait while meter history loads.");
      return;
    }

    if (historyError || !allocationHistory) {
      notify("Could not load allocation history. Please select the allocation again.");
      return;
    }

    if (form.current_reading === "") {
      notify("Please enter the current meter reading.");
      return;
    }

    if (currentReading < previousReading) {
      notify("Current reading cannot be less than previous reading.");
      return;
    }

    try {
      setActionLoading(true);

      await createInvoice({
        allocation_id: form.allocation_id,
        current_reading: currentReading,
        other_charges: form.other_charges,
        due_date: form.due_date,
      });

      setShowCreate(false);

      setForm({
        allocation_id: "",
        current_reading: "",
        other_charges: "0.00",
        due_date: "",
      });

      setAllocationHistory(null);
      setHistoryError("");

      notify("Invoice generated successfully.");

      if (page === 1) {
        await fetchInvoices();
      } else {
        setPage(1);
      }

      await fetchSupportingData();
    } catch (err) {
      notify(getError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleView = async (invoiceId) => {
    try {
      setActionLoading(true);
      const data = await getInvoice(invoiceId);
      setSelectedInvoice(data);
    } catch (err) {
      notify(getError(err));
    } finally {
      setActionLoading(false);
    }
  };

  const closeCreateModal = () => {
    if (actionLoading) return;

    setShowCreate(false);
    setAllocationHistory(null);
    setHistoryError("");
    setReadingLoading(false);

    setForm({
      allocation_id: "",
      current_reading: "",
      other_charges: "0.00",
      due_date: "",
    });
  };

  const paidAmount = invoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((sum, invoice) => sum + Number(invoice.total_amount), 0);

  const pendingAmount = invoices
    .filter((invoice) => invoice.status !== "paid")
    .reduce((sum, invoice) => sum + Number(invoice.total_amount), 0);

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
              <FileText size={20} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Invoices
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Generate and manage monthly tenant bills.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98] sm:self-auto"
        >
          <Plus size={18} />
          Generate Invoice
        </button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Invoices"
          value={pagination.total}
          icon={<Receipt />}
        />

        <StatCard
          title="Paid on this page"
          value={currency(paidAmount)}
          icon={<IndianRupee />}
        />

        <StatCard
          title="Outstanding on this page"
          value={currency(pendingAmount)}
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input sm:w-48"
        >
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial</option>
        </select>

        <button
          onClick={fetchInvoices}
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
          <button onClick={fetchInvoices} className="font-semibold">
            Retry
          </button>
        </div>
      )}

      {/* Invoice Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Invoice History
          </h2>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-semibold text-slate-800">
              No invoices found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Generate an invoice or change your filters.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredInvoices.map((invoice) => {
                const allocation = allocationMap[invoice.allocation_id];
                const room = roomMap[allocation?.room_id];

                return (
                  <div key={invoice.id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">
                          {allocation?.tenant?.name || "Tenant"}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {room?.name || "Room"}
                        </p>
                      </div>
                      <StatusBadge status={invoice.status} />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {formatDate(invoice.billing_start)} –{" "}
                        {formatDate(invoice.billing_end)}
                      </span>
                      <span>Due {formatDate(invoice.due_date)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <p className="text-base font-extrabold text-slate-900">
                        {currency(invoice.total_amount)}
                      </p>
                      <button
                        onClick={() => handleView(invoice.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-sky-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-sky-100"
                      >
                        <Eye size={14} />
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-slate-50/80 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Tenant / Room</th>
                    <th className="px-5 py-4">Billing Period</th>
                    <th className="px-5 py-4">Due Date</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((invoice) => {
                    const allocation = allocationMap[invoice.allocation_id];
                    const room = roomMap[allocation?.room_id];

                    return (
                      <tr key={invoice.id} className="hover:bg-sky-50/40">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {allocation?.tenant?.name || "Tenant"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {room?.name || "Room"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatDate(invoice.billing_start)}
                          {" – "}
                          {formatDate(invoice.billing_end)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatDate(invoice.due_date)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                          {currency(invoice.total_amount)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={invoice.status} />
                        </td>

                        <td className="px-5 py-4">
                          <button
                            onClick={() => handleView(invoice.id)}
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                            title="View invoice"
                          >
                            <Eye size={17} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && pagination.total_pages > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">
              Page {page} of {pagination.total_pages}
              {" · "}
              {pagination.total} invoices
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

      {/* Generate Invoice Modal */}
      <Modal
        open={showCreate}
        onClose={closeCreateModal}
        title="Generate Monthly Invoice"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Active Tenant / Allocation">
            <select
              required
              value={form.allocation_id}
              onChange={(e) => handleAllocationChange(e.target.value)}
              className="input"
              disabled={readingLoading || actionLoading}
            >
              <option value="">Select allocation</option>

              {activeAllocations.map((allocation) => (
                <option key={allocation.id} value={allocation.id}>
                  {allocation.tenant?.name || "Tenant"} ·{" "}
                  {roomMap[allocation.room_id]?.name || "Room"}
                </option>
              ))}
            </select>
          </Field>

          {selectedAllocation && (
            <>
              {readingLoading && (
                <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                  <Loader2 size={16} className="animate-spin" />
                  Loading previous meter reading...
                </div>
              )}

              {historyError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} />
                  {historyError}
                </div>
              )}

              {!readingLoading && !historyError && allocationHistory && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Info
                      label="Monthly Rent"
                      value={currency(selectedAllocation.rent_snapshot)}
                    />
                    <Info
                      label="Electricity Rate"
                      value={`${currency(selectedAllocation.electricity_rate)}/unit`}
                    />
                    <Info
                      label="Previous Meter Reading"
                      value={`${previousReading} units`}
                    />
                    <Info
                      label="Room"
                      value={selectedRoom?.name || "—"}
                    />
                  </div>

                  <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-4">
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-blue-900">
                      <Zap size={17} className="text-blue-600" />
                      Electricity Reading
                    </h3>

                    <Field label="Current Meter Reading">
                      <input
                        type="number"
                        min={previousReading}
                        step="1"
                        required
                        value={form.current_reading}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            current_reading: e.target.value,
                          }))
                        }
                        className="input"
                        placeholder="Enter current reading"
                      />
                    </Field>

                    <p className="mt-2 text-xs text-blue-700">
                      Previous reading is taken from the latest invoice.
                      For the first invoice, the allocation's initial
                      meter reading is used.
                    </p>

                    {form.current_reading !== "" && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <Info
                          label="Units Consumed"
                          value={`${Math.max(0, unitsConsumed)} units`}
                        />
                        <Info
                          label="Electricity Amount"
                          value={currency(estimatedElectricity)}
                        />
                      </div>
                    )}
                  </div>

                  <Field label="Other Charges">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.other_charges}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          other_charges: e.target.value,
                        }))
                      }
                      className="input"
                    />
                  </Field>

                  <Field label="Due Date">
                    <input
                      type="date"
                      required
                      value={form.due_date}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          due_date: e.target.value,
                        }))
                      }
                      className="input"
                    />
                  </Field>

                  <div className="rounded-xl bg-slate-900 p-4 text-white">
                    <p className="text-sm text-slate-400">
                      Indicative total
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {currency(estimatedTotal)}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Final invoice amount is calculated by the backend.
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeCreateModal}
              disabled={actionLoading}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              Cancel
            </button>

            <SubmitButton
              loading={actionLoading || readingLoading}
              disabled={
                !form.allocation_id ||
                !allocationHistory ||
                !!historyError
              }
            >
              Generate Invoice
            </SubmitButton>
          </div>
        </form>
      </Modal>

      {/* Invoice Details Modal */}
      <Modal
        open={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title="Invoice Details"
      >
        {selectedInvoice && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Invoice ID</p>
                <p className="mt-1 break-all text-xs font-medium text-slate-800">
                  {selectedInvoice.id}
                </p>
              </div>
              <StatusBadge status={selectedInvoice.status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Info
                label="Billing Start"
                value={formatDate(selectedInvoice.billing_start)}
              />
              <Info
                label="Billing End"
                value={formatDate(selectedInvoice.billing_end)}
              />
              <Info
                label="Due Date"
                value={formatDate(selectedInvoice.due_date)}
              />
              <Info
                label="Monthly Rent"
                value={currency(selectedInvoice.rent_amount)}
              />
              <Info
                label="Previous Reading"
                value={selectedInvoice.previous_reading}
              />
              <Info
                label="Current Reading"
                value={selectedInvoice.current_reading}
              />
              <Info
                label="Units Consumed"
                value={selectedInvoice.units_consumed}
              />
              <Info
                label="Electricity Rate"
                value={`${currency(selectedInvoice.electricity_rate)}/unit`}
              />
              <Info
                label="Electricity Amount"
                value={currency(selectedInvoice.electricity_amount)}
              />
              <Info
                label="Other Charges"
                value={currency(selectedInvoice.other_charges)}
              />
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm text-blue-700">Total Amount</p>
              <p className="mt-1 text-2xl font-bold text-blue-900">
                {currency(selectedInvoice.total_amount)}
              </p>
            </div>

            <div>
              <h3 className="mb-3 font-semibold text-slate-900">
                Payment History
              </h3>

              {selectedInvoice.payments?.length ? (
                <div className="space-y-2">
                  {selectedInvoice.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {currency(payment.amount)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {payment.payment_method || "Payment"}
                        </p>
                      </div>
                      <p className="text-xs text-slate-500">
                        {formatDate(payment.paid_at)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No payments recorded yet.
                </p>
              )}
            </div>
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
        <p className="mt-1 text-xl font-extrabold text-slate-900">{value}</p>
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

function Info({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value ?? "—"}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    paid: "bg-emerald-50 text-emerald-700",
    unpaid: "bg-amber-50 text-amber-700",
    partial: "bg-blue-50 text-blue-700",
    overdue: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "unknown"}
    </span>
  );
}

function SubmitButton({ loading, disabled, children }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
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
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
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
