import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wallet,
  IndianRupee,
  Clock,
  CheckCircle2,
  Plus,
  X,
  Search,
  RefreshCw,
  CreditCard,
  Banknote,
  Smartphone,
  AlertCircle,
  Loader2,
  Receipt,
} from "lucide-react";

import api from "../api";
import { createPayment } from "../api.js";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const statusStyle = {
  unpaid: "bg-rose-50 text-rose-600",
  partial: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-600",
};

const getError = (error) =>
  error.response?.data?.detail ||
  error.response?.data?.message ||
  "Something went wrong. Please try again.";

export default function Payments() {
  const [invoices, setInvoices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [allocations, setAllocations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  const [paymentResult, setPaymentResult] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [invoiceRes, allocationRes, roomRes] = await Promise.all([
        api.get("/invoices/", {
          params: { page: 1, limit: 100 },
        }),
        api.get("/allocations/", {
          params: { page: 1, limit: 100 },
        }),
        api.get("/rooms/", {
          params: { page: 1, limit: 100 },
        }),
      ]);

      const invoiceData = invoiceRes.data.data;
      const allocationData = allocationRes.data.data;
      const roomData = roomRes.data.data;

      setInvoices(
        Array.isArray(invoiceData) ? invoiceData : invoiceData.items || [],
      );

      setAllocations(
        Array.isArray(allocationData)
          ? allocationData
          : allocationData.items || [],
      );

      setRooms(Array.isArray(roomData) ? roomData : roomData.items || []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const roomMap = useMemo(
    () => Object.fromEntries(rooms.map((room) => [room.id, room])),
    [rooms],
  );

  const allocationMap = useMemo(
    () =>
      Object.fromEntries(
        allocations.map((allocation) => [allocation.id, allocation]),
      ),
    [allocations],
  );

  const invoiceDetails = (invoice) => {
    const allocation = allocationMap[invoice.allocation_id];
    const room = allocation ? roomMap[allocation.room_id] : null;

    return {
      roomName: room?.name || "Room",
      tenantName: allocation?.tenant?.name || "Tenant",
    };
  };

  const getPaidAmount = (invoice) =>
    Number(invoice.total_amount) -
    Number(invoice.remaining_amount ?? invoice.total_amount);

  // The backend invoice list does not expose remaining_amount.
  // Use the payment result after a payment and otherwise rely on status.
  const getStatus = (invoice) => invoice.status || "unpaid";

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const status = getStatus(invoice);
      const details = invoiceDetails(invoice);

      const matchesFilter = filter === "all" || status === filter;

      const matchesSearch = [details.roomName, details.tenantName, invoice.id]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [invoices, filter, search, allocationMap, roomMap]);

  const stats = useMemo(() => {
    const unpaid = invoices.filter(
      (invoice) => getStatus(invoice) === "unpaid",
    );

    const partial = invoices.filter(
      (invoice) => getStatus(invoice) === "partial",
    );

    const paid = invoices.filter((invoice) => getStatus(invoice) === "paid");

    return {
      unpaid: unpaid.length,
      partial: partial.length,
      paid: paid.length,
      total: invoices.length,
      billed: invoices.reduce(
        (sum, invoice) => sum + Number(invoice.total_amount || 0),
        0,
      ),
    };
  }, [invoices]);

  const openPaymentModal = (invoice) => {
    setSelectedInvoice(invoice.id);
    setAmount("");
    setPaymentMethod("cash");
    setNotes("");
    setPaymentResult(null);
    setShowModal(true);
  };

  const selectedInvoiceData = invoices.find(
    (invoice) => invoice.id === selectedInvoice,
  );

  const handlePayment = async (event) => {
    event.preventDefault();

    if (!selectedInvoiceData) return;

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError("Enter a valid payment amount");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const result = await createPayment({
        invoice_id: selectedInvoice,
        amount: paymentAmount.toFixed(2),
        payment_method: paymentMethod,
        notes: notes.trim() || null,
      });

      setPaymentResult(result);

      setToast("Payment recorded successfully");
      await loadData();

      setTimeout(() => setToast(""), 3000);
    } catch (err) {
      setError(getError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setPaymentResult(null);
  };

  const statCards = [
    {
      label: "Total invoices",
      value: stats.total,
      icon: Receipt,
      color: "bg-blue-50 text-blue-600 ring-1 ring-blue-100",
    },
    {
      label: "Unpaid invoices",
      value: stats.unpaid,
      icon: Clock,
      color: "bg-rose-50 text-rose-600",
    },
    {
      label: "Partial invoices",
      value: stats.partial,
      icon: Wallet,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Paid invoices",
      value: stats.paid,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
  ];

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
              <CreditCard size={20} />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Payments
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Record payments and manage invoice collections.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-xs transition hover:border-blue-300 hover:bg-sky-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="rounded-2xl border border-sky-100/90 bg-white p-4 shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)] sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-500 sm:text-sm">
                    {stat.label}
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:mt-2 sm:text-2xl">
                    {stat.value}
                  </h2>
                </div>

                <div className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${stat.color}`}>
                  <Icon size={20} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Total billed */}
      <div className="rounded-2xl border border-blue-900/10 bg-gradient-to-r from-[#0B1F44] via-[#102B5C] to-blue-700 p-5 text-white shadow-md sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="rounded-xl bg-white/15 p-3 backdrop-blur-sm">
            <IndianRupee size={22} />
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-sky-200">
              Total invoice value
            </p>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              {currency(stats.billed)}
            </h2>
          </div>
        </div>
      </div>

      {/* Invoice list */}
      <section className="overflow-hidden rounded-2xl border border-sky-100/90 bg-white shadow-[0_2px_12px_-3px_rgba(14,116,244,0.06)]">
        <div className="flex flex-col gap-4 border-b border-sky-100/80 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Invoice payments</h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Select an invoice to record a payment.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search room or tenant..."
                className="input pl-10 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="input sm:w-44"
            >
              <option value="all">All invoices</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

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
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <Receipt size={35} className="text-slate-300" />
            <h3 className="mt-4 font-semibold text-slate-800">
              No invoices found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredInvoices.map((invoice) => {
                const details = invoiceDetails(invoice);
                const status = getStatus(invoice);

                return (
                  <div key={invoice.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">
                          {details.roomName}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {details.tenantName}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                          statusStyle[status] || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {status}
                      </span>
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

                      {status !== "paid" ? (
                        <button
                          onClick={() => openPaymentModal(invoice)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                        >
                          <Plus size={14} />
                          Record payment
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600">
                          Fully paid
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Invoice / Room</th>
                    <th className="px-5 py-4">Billing period</th>
                    <th className="px-5 py-4">Total amount</th>
                    <th className="px-5 py-4">Due date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((invoice, index) => {
                    const details = invoiceDetails(invoice);
                    const status = getStatus(invoice);

                    return (
                      <motion.tr
                        key={invoice.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.025 }}
                        className="transition hover:bg-sky-50/40"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {details.roomName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {details.tenantName}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatDate(invoice.billing_start)} –{" "}
                          {formatDate(invoice.billing_end)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {currency(invoice.total_amount)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatDate(invoice.due_date)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              statusStyle[status] || "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          {status !== "paid" ? (
                            <button
                              onClick={() => openPaymentModal(invoice)}
                              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                              <Plus size={14} />
                              Record payment
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-emerald-600">
                              Fully paid
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Payment modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Record payment
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Add a payment against this invoice.
                  </p>
                </div>

                <button
                  onClick={closeModal}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={19} />
                </button>
              </div>

              {paymentResult ? (
                <div className="p-6 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={34} />
                  </div>

                  <h3 className="mt-4 text-xl font-bold text-slate-900">
                    Payment recorded!
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Your payment has been saved successfully.
                  </p>

                  <div className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-left">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Total paid</span>
                      <strong>{currency(paymentResult.paid_amount)}</strong>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Remaining</span>
                      <strong>
                        {currency(paymentResult.remaining_amount)}
                      </strong>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Invoice status</span>
                      <strong className="capitalize text-blue-600">
                        {paymentResult.invoice_status}
                      </strong>
                    </div>
                  </div>

                  <button
                    onClick={closeModal}
                    className="mt-6 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePayment} className="space-y-5 p-5">
                  {selectedInvoiceData && (
                    <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                        Selected invoice
                      </p>

                      <p className="mt-1 font-semibold text-slate-900">
                        {invoiceDetails(selectedInvoiceData).roomName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Due date: {formatDate(selectedInvoiceData.due_date)}
                      </p>

                      <p className="mt-3 text-xl font-bold text-blue-700">
                        {currency(selectedInvoiceData.total_amount)}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Payment amount
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Enter amount"
                      className="input py-3"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Payment method
                    </label>

                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="input py-3"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank transfer</option>
                      <option value="cheque">Cheque</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Notes (optional)
                    </label>

                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      maxLength={255}
                      placeholder="Add payment reference or notes..."
                      className="input resize-none py-3"
                    />
                  </div>

                  {error && <p className="text-sm text-rose-600">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Wallet size={17} />
                        Confirm payment
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xl"
          >
            <CheckCircle2 size={18} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
