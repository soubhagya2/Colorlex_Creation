import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  IndianRupee,
  RefreshCw,
  Search,
  Wallet,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiFetch } from '../../services/api';
import { Skeleton, TableRowsSkeleton } from '../../components/skeletons/Skeleton';

const getOrderAmount = (o) =>
  o?.totalAmount != null
    ? Math.max(0, Number(o.totalAmount || 0) - Number(o.discountAmount || 0) + Number(o.shippingAmount || 0))
    : Number(o?.finalAmount || 0);

const formatMethodLabel = (method) => {
  if (method === 'razorpay') return 'Paid Online';
  if (method === 'cod') return 'Pay After Ready';
  return (method || 'Online').toUpperCase();
};

const PAYMENT_BADGE = {
  paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  failed: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

const PAYMENT_LABEL = {
  paid: 'PAID',
  pending: 'DUE',
  failed: 'FAILED',
};

export default function AdminPayments() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'paid' | 'pending' | 'failed'
  const [methodFilter, setMethodFilter] = useState('all'); // 'all' | 'razorpay' | 'cod'
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/orders/admin/all');
      if (res.success) setOrders(res.data || []);
    } catch (err) {
      toast.error('Failed to load payment records', { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handlePaymentStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    const label = newStatus === 'paid' ? 'Paid' : newStatus === 'pending' ? 'Due' : 'Failed';
    const toastId = toast.loading(`Marking payment as ${label}...`);
    try {
      const res = await apiFetch(`/orders/${orderId}/payment-status`, {
        method: 'PUT',
        body: JSON.stringify({ paymentStatus: newStatus }),
      });
      if (res.success) {
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, paymentStatus: newStatus } : o))
        );
        toast.success(`Payment marked as ${label}`, { id: toastId });
      }
    } catch (err) {
      toast.error('Failed to update payment status', { id: toastId, description: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const summary = useMemo(() => {
    let paidTotal = 0;
    let paidCount = 0;
    let dueTotal = 0;
    let dueCount = 0;
    let onlineTotal = 0;
    let onlineCount = 0;
    let codDueCount = 0;
    let codPaidCount = 0;
    let failedCount = 0;

    for (const o of orders) {
      const amt = getOrderAmount(o);
      const isCancelled = o.orderStatus === 'Cancelled';

      if (o.paymentStatus === 'paid') {
        paidTotal += amt;
        paidCount += 1;
        if (o.paymentMethod === 'razorpay') {
          onlineTotal += amt;
          onlineCount += 1;
        }
        if (o.paymentMethod === 'cod') codPaidCount += 1;
      } else if (o.paymentStatus === 'pending') {
        if (!isCancelled) {
          dueTotal += amt;
          dueCount += 1;
        }
        if (o.paymentMethod === 'cod' && !isCancelled) codDueCount += 1;
      } else if (o.paymentStatus === 'failed') {
        failedCount += 1;
      }
    }

    return {
      paidTotal,
      paidCount,
      dueTotal,
      dueCount,
      onlineTotal,
      onlineCount,
      codDueCount,
      codPaidCount,
      failedCount,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.paymentStatus !== statusFilter) return false;
      if (methodFilter !== 'all' && o.paymentMethod !== methodFilter) return false;
      if (!q) return true;

      const name = (o.customer?.name || o.guestInfo?.name || '').toLowerCase();
      const email = (o.customer?.email || o.guestInfo?.email || '').toLowerCase();
      const phone = (o.customer?.phone || o.guestInfo?.phone || '').toLowerCase();
      const rzpId = (o.paymentDetails?.razorpayPaymentId || '').toLowerCase();

      return (
        (o.orderNumber || '').toLowerCase().includes(q) ||
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        rzpId.includes(q)
      );
    });
  }, [orders, statusFilter, methodFilter, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Payments & Dues Tracking</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Track who has paid online, pending Pay After Ready dues, and transaction references.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchOrders}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/70 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Collected</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 space-y-2">
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          ) : (
            <div className="content-reveal">
              <div className="mt-2 text-2xl font-black text-emerald-400">₹{summary.paidTotal.toFixed(2)}</div>
              <p className="mt-1 text-xs text-slate-400">{summary.paidCount} paid orders</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-slate-900/70 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Dues</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 space-y-2">
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="h-3 w-32 rounded" />
            </div>
          ) : (
            <div className="content-reveal">
              <div className="mt-2 text-2xl font-black text-amber-400">₹{summary.dueTotal.toFixed(2)}</div>
              <p className="mt-1 text-xs text-slate-400">{summary.dueCount} orders with payment due</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-purple-500/25 bg-slate-900/70 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Paid Online (Razorpay)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
              <CreditCard className="h-4 w-4" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 space-y-2">
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="h-3 w-28 rounded" />
            </div>
          ) : (
            <div className="content-reveal">
              <div className="mt-2 text-2xl font-black text-white">₹{summary.onlineTotal.toFixed(2)}</div>
              <p className="mt-1 text-xs text-slate-400">{summary.onlineCount} online transactions</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pay After Ready</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          {loading ? (
            <div className="mt-2 space-y-2">
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-3 w-36 rounded" />
            </div>
          ) : (
            <div className="content-reveal">
              <div className="mt-2 text-2xl font-black text-white">
                {summary.codDueCount} <span className="text-sm font-semibold text-amber-400">Due</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{summary.codPaidCount} collected on delivery/pickup</p>
            </div>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { key: 'all', label: `All (${orders.length})` },
          { key: 'paid', label: `Paid (${summary.paidCount})` },
          { key: 'pending', label: `Due / Pending (${orders.filter((o) => o.paymentStatus === 'pending').length})` },
          { key: 'failed', label: `Failed (${summary.failedCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              statusFilter === tab.key
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Method Filter */}
      <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Order #, Customer, Phone, or Payment ID..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Payment Methods</option>
            <option value="razorpay">Paid Online (Razorpay)</option>
            <option value="cod">Pay After Ready</option>
          </select>
        </div>

        <span className="text-xs text-slate-400 font-semibold">{filteredOrders.length} Records</span>
      </div>

      {/* Payments Table */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-slate-900/80 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <th className="p-4">Order # & Date</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Method & Reference</th>
              <th className="p-4">Order Status</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Payment Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-sm">
            {loading ? (
              <TableRowsSkeleton
                rows={6}
                columns={['stack', 'stack', 'stack', 'badge', 'price', 'badge', 'actions']}
              />
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-slate-400">
                  No matching payment records found.
                </td>
              </tr>
            ) : (
              filteredOrders.map((o) => {
                const amt = getOrderAmount(o);
                const customerName = o.customer?.name || o.guestInfo?.name || 'Guest';
                const customerContact =
                  o.customer?.phone || o.guestInfo?.phone || o.customer?.email || o.guestInfo?.email || 'N/A';
                const rzpPaymentId = o.paymentDetails?.razorpayPaymentId;
                const badgeCls = PAYMENT_BADGE[o.paymentStatus] || PAYMENT_BADGE.pending;
                const badgeLabel = PAYMENT_LABEL[o.paymentStatus] || o.paymentStatus;

                return (
                  <tr key={o._id} className="content-reveal hover:bg-slate-900/50 transition-colors">
                    <td className="p-4">
                      <span className="font-extrabold text-white block">{o.orderNumber}</span>
                      <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</span>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-slate-200 block">{customerName}</span>
                      <span className="text-xs text-slate-500 block truncate max-w-[190px]">{customerContact}</span>
                    </td>
                    <td className="p-4 text-xs">
                      <span className="font-semibold text-slate-200 block">
                        {formatMethodLabel(o.paymentMethod)}
                      </span>
                      {rzpPaymentId ? (
                        <span className="font-mono text-[11px] text-purple-300 block">{rzpPaymentId}</span>
                      ) : (
                        <span className="text-[11px] text-slate-500 block">
                          {o.paymentMethod === 'cod' ? 'Collect on delivery/pickup' : '—'}
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs">
                      <span
                        className={`inline-flex rounded-lg px-2.5 py-1 font-bold ${
                          o.orderStatus === 'Cancelled'
                            ? 'bg-rose-500/10 text-rose-400'
                            : o.orderStatus === 'Delivered'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="p-4 font-black text-white">
                      <span className="inline-flex items-center">
                        <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                        {amt.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide ${badgeCls}`}
                      >
                        {o.paymentStatus === 'paid' && <CheckCircle2 className="h-3 w-3" />}
                        {o.paymentStatus === 'pending' && <Clock className="h-3 w-3" />}
                        {o.paymentStatus === 'failed' && <XCircle className="h-3 w-3" />}
                        {badgeLabel}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {o.paymentStatus !== 'paid' ? (
                          <button
                            type="button"
                            disabled={updatingId === o._id}
                            onClick={() => handlePaymentStatusChange(o._id, 'paid')}
                            className="rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-600/30 disabled:opacity-50"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingId === o._id}
                            onClick={() => handlePaymentStatusChange(o._id, 'pending')}
                            className="rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                          >
                            Mark Due
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => window.open(`${API_BASE_URL}/orders/${o._id}/invoice`, '_blank')}
                          title="View Invoice"
                          className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
