import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import {
  Search,
  Package,
  Palette,
  Printer,
  Truck,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  MapPin,
  Clock,
  FileText,
  MessageCircle,
  AlertCircle,
  Loader2,
  X,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, API_BASE_URL, getMediaUrl } from '../services/api';

const SECTION = 'mx-8';

const PIPELINE = [
  {
    key: 'Pending',
    label: 'Order Placed',
    desc: 'Order received & queued',
    icon: Package
  },
  {
    key: 'Design Review',
    label: 'Design Review',
    desc: 'Prepress & artwork check',
    icon: Palette
  },
  {
    key: 'Printing',
    label: 'In Production',
    desc: 'Printing & finishing',
    icon: Printer
  },
  {
    key: 'Shipped',
    label: 'Shipped',
    desc: 'Dispatched with courier',
    icon: Truck
  },
  {
    key: 'Delivered',
    label: 'Delivered',
    desc: 'Completed & received',
    icon: CheckCircle2
  }
];

const STATUS_BADGE = {
  Pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'Design Review': 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  Printing: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  Shipped: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  Delivered: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  Cancelled: 'border-rose-500/30 bg-rose-500/10 text-rose-300'
};

function formatDate(dateValue, includeTime = false) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return includeTime
    ? d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
}

function formatPaymentMethod(method) {
  if (!method) return 'Online';
  if (method === 'cod') return 'Pay After Ready';
  if (method.includes('razorpay')) return 'Razorpay';
  if (method.includes('stripe')) return 'Card / Stripe';
  if (method === 'upi') return 'UPI';
  return method.toUpperCase();
}

export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orderNumber: paramOrder } = useParams();
  const initialQuery = paramOrder || searchParams.get('order') || '';

  const [query, setQuery] = useState(initialQuery);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [recentOrder, setRecentOrder] = useState(() => {
    try {
      return localStorage.getItem('colorlex_last_order') || '';
    } catch {
      return '';
    }
  });

  const performTrack = useCallback(
    async (targetQuery, updateUrl = true) => {
      const trimmed = String(targetQuery || '').trim();
      if (!trimmed) {
        setError('Please enter your Order Number (e.g. CLX-...) or Tracking ID.');
        setOrder(null);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const res = await apiFetch(`/orders/track?orderNumber=${encodeURIComponent(trimmed)}`);
        if (res.success && res.data) {
          setOrder(res.data);
          if (updateUrl) {
            setSearchParams({ order: res.data.orderNumber }, { replace: true });
          }
          try {
            localStorage.setItem('colorlex_last_order', res.data.orderNumber);
            setRecentOrder(res.data.orderNumber);
          } catch {
            // Ignore storage errors
          }
        } else {
          setOrder(null);
          setError(res.message || 'Order not found. Please verify your Order Number.');
        }
      } catch (err) {
        setOrder(null);
        setError(err.message || 'Unable to fetch order status right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performTrack(initialQuery, false);
    }
  }, [initialQuery, performTrack]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performTrack(query, true);
  };

  const handleCopy = async (text, field) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      toast.error('Failed to copy');
    }
  };

  const isCancelled = order?.orderStatus === 'Cancelled';
  const currentStepIdx = order
    ? Math.max(0, PIPELINE.findIndex((s) => s.key === order.orderStatus))
    : 0;
  const progressPct = isCancelled
    ? 0
    : Math.round((currentStepIdx / (PIPELINE.length - 1)) * 100);

  return (
    <div className="space-y-6 pb-12 pt-6 sm:space-y-8 sm:pt-10">
      {/* Header & Search */}
      <section className={SECTION}>
        <div className="mx-auto max-w-3xl space-y-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-900/50 px-3.5 py-1 text-xs font-bold text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5 text-purple-400" />
            <span>Instant Order Lookup — No Sign-In Required</span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl md:text-5xl">
            Track Your{' '}
            <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Print Order
            </span>
          </h1>

          <p className="mx-auto max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Enter your ColorLex Order Number (e.g. <span className="font-mono text-purple-300">CLX-849201</span>) or
            courier Tracking ID to view real-time prepress, production, and delivery updates.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-2xl flex-col gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-2.5 shadow-2xl shadow-slate-950/60 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Order Number (e.g. CLX-123456) or Tracking ID..."
                aria-label="Order Number or Tracking ID"
                className="w-full rounded-xl bg-slate-950/80 py-3 pl-10 pr-9 font-mono text-xs text-white placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/60 sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setError('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-purple-950/50 transition hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <span>Track Order</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {recentOrder && recentOrder !== order?.orderNumber && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <span>Last tracked:</span>
              <button
                type="button"
                onClick={() => {
                  setQuery(recentOrder);
                  performTrack(recentOrder, true);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono font-bold text-purple-300 transition hover:border-purple-500/60 hover:bg-slate-800"
              >
                {recentOrder}
              </button>
            </div>
          )}

          {error && (
            <div className="mx-auto flex max-w-2xl items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-left text-xs text-rose-200 sm:text-sm">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </section>

      {/* Tracking Result */}
      {order && (
        <section className={SECTION}>
          <div className="mx-auto max-w-5xl space-y-6">
            {/* Summary Header */}
            <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-lg font-black text-white sm:text-xl">
                      {order.orderNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.orderNumber, 'orderNumber')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white"
                      title="Copy Order Number"
                    >
                      {copiedField === 'orderNumber' ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                        STATUS_BADGE[order.orderStatus] || STATUS_BADGE.Pending
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Ordered by <span className="font-semibold text-slate-200">{order.customerFirstName}</span> on{' '}
                    {formatDate(order.createdAt, true)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:text-right">
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Order Total
                    </span>
                    <span className="text-xl font-black text-white">
                      ₹{Number(order.finalAmount || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-slate-800 hidden sm:block" />
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-left">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Payment ({formatPaymentMethod(order.paymentMethod)})
                    </span>
                    <span
                      className={`text-xs font-bold capitalize ${
                        order.paymentStatus === 'paid'
                          ? 'text-emerald-400'
                          : order.paymentStatus === 'failed'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                      }`}
                    >
                      {order.paymentStatus || 'pending'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Production & Delivery Stepper */}
              <div className="pt-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Live Production & Delivery Timeline
                  </span>
                  <span className="text-xs text-slate-400">
                    Last updated: <span className="text-slate-200">{formatDate(order.updatedAt, true)}</span>
                  </span>
                </div>

                {isCancelled ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-950/30 p-4 text-rose-200">
                    <XCircle className="h-6 w-6 shrink-0 text-rose-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">This order has been cancelled</h3>
                      <p className="text-xs text-rose-200/80">
                        If you believe this is a mistake or need assistance with a refund, please contact our support team.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    {/* Desktop progress bar */}
                    <div className="relative hidden md:block">
                      <div className="absolute left-6 right-6 top-6 h-1 rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-purple-500 to-cyan-400 transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="relative grid grid-cols-5 gap-3">
                        {PIPELINE.map((step, idx) => {
                          const Icon = step.icon;
                          const isCompleted = idx < currentStepIdx || order.orderStatus === 'Delivered';
                          const isCurrent = idx === currentStepIdx && order.orderStatus !== 'Delivered';

                          return (
                            <div key={step.key} className="flex flex-col items-center text-center">
                              <div
                                className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border transition-all ${
                                  isCurrent
                                    ? 'border-purple-400 bg-purple-600 text-white shadow-lg shadow-purple-600/40 ring-4 ring-purple-500/20'
                                    : isCompleted
                                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                                      : 'border-slate-800 bg-slate-950 text-slate-500'
                                }`}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <span
                                className={`mt-3 text-xs font-bold ${
                                  isCurrent
                                    ? 'text-purple-300'
                                    : isCompleted
                                      ? 'text-emerald-300'
                                      : 'text-slate-500'
                                }`}
                              >
                                {step.label}
                              </span>
                              <span className="mt-0.5 text-[11px] text-slate-400">{step.desc}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile vertical stepper */}
                    <div className="space-y-4 md:hidden">
                      {PIPELINE.map((step, idx) => {
                        const Icon = step.icon;
                        const isCompleted = idx < currentStepIdx || order.orderStatus === 'Delivered';
                        const isCurrent = idx === currentStepIdx && order.orderStatus !== 'Delivered';

                        return (
                          <div key={step.key} className="flex items-start gap-3.5">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                                isCurrent
                                  ? 'border-purple-400 bg-purple-600 text-white ring-4 ring-purple-500/20'
                                  : isCompleted
                                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                                    : 'border-slate-800 bg-slate-950 text-slate-500'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="pt-0.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-xs font-bold ${
                                    isCurrent
                                      ? 'text-purple-300'
                                      : isCompleted
                                        ? 'text-emerald-300'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {step.label}
                                </span>
                                {isCurrent && (
                                  <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                                    Current
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400">{step.desc}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Two-Column Details */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              {/* Left: Shipment & Courier Info */}
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-6 lg:col-span-2">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Truck className="h-4 w-4 text-cyan-400" />
                  <span>Shipment & Delivery Info</span>
                </h2>

                <div className="space-y-3 rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Courier Partner</span>
                    <span className="font-bold text-white">
                      {order.trackingInfo?.carrier || 'Assigned upon dispatch'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Tracking ID</span>
                    {order.trackingInfo?.trackingNumber ? (
                      <button
                        type="button"
                        onClick={() => handleCopy(order.trackingInfo.trackingNumber, 'trackingNumber')}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-cyan-300 hover:text-cyan-200"
                      >
                        <span>{order.trackingInfo.trackingNumber}</span>
                        {copiedField === 'trackingNumber' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : (
                      <span className="text-slate-500">Pending dispatch</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Est. Delivery</span>
                    </span>
                    <span className="font-semibold text-emerald-300">
                      {order.trackingInfo?.estimatedDelivery || '2–4 Business Days after print'}
                    </span>
                  </div>

                  {order.trackingInfo?.shippedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Dispatched On</span>
                      <span className="font-semibold text-slate-200">
                        {formatDate(order.trackingInfo.shippedAt)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                    <span className="flex items-center gap-1 text-slate-400">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Destination</span>
                    </span>
                    <span className="text-right font-semibold text-white">
                      {[order.shippingDestination?.city, order.shippingDestination?.state, order.shippingDestination?.country]
                        .filter(Boolean)
                        .join(', ') || 'India'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => window.open(`${API_BASE_URL}/orders/${order._id}/invoice`, '_blank')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-bold text-white transition hover:border-slate-600 hover:bg-slate-800"
                  >
                    <FileText className="h-4 w-4 text-purple-400" />
                    <span>View / Print Tax Invoice</span>
                  </button>

                  <a
                    href={`https://wa.me/917735249873?text=${encodeURIComponent(
                      `Hi ColorLex, I need help with my order ${order.orderNumber} (Status: ${order.orderStatus}).`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat on WhatsApp About This Order</span>
                  </a>
                </div>
              </div>

              {/* Right: Items & Price Breakdown */}
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-6 lg:col-span-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    <Package className="h-4 w-4 text-purple-400" />
                    <span>Order Items ({order.items?.length || 0})</span>
                  </h2>
                  <Link
                    to="/catalog"
                    className="text-xs font-bold text-purple-400 transition hover:text-purple-300"
                  >
                    Order Again &rarr;
                  </Link>
                </div>

                <div className="divide-y divide-slate-800/80 rounded-2xl border border-slate-800/90 bg-slate-950/70">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 p-4">
                      <div className="flex items-start gap-3">
                        {item.image ? (
                          <img
                            src={getMediaUrl(item.image)}
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-xl border border-slate-800 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-500">
                            <Printer className="h-5 w-5" />
                          </div>
                        )}
                        <div className="space-y-1">
                          <h3 className="text-xs font-bold text-white sm:text-sm">{item.title}</h3>
                          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-300">
                            {item.variantSelections?.size && (
                              <span className="rounded-md bg-slate-800 px-2 py-0.5">
                                {item.variantSelections.size}
                              </span>
                            )}
                            {item.variantSelections?.material && (
                              <span className="rounded-md bg-slate-800 px-2 py-0.5">
                                {item.variantSelections.material}
                              </span>
                            )}
                            {item.variantSelections?.finish && (
                              <span className="rounded-md bg-slate-800 px-2 py-0.5">
                                {item.variantSelections.finish}
                              </span>
                            )}
                            {item.variantSelections?.turnaround && (
                              <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-purple-300">
                                {item.variantSelections.turnaround}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">Qty: {item.quantity} units</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-white sm:text-sm">
                        ₹{Number(item.calculatedPrice || 0).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Price Breakdown */}
                <div className="space-y-2 rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-200">
                      ₹{Number(order.totalAmount || 0).toFixed(2)}
                    </span>
                  </div>
                  {Number(order.discountAmount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span>
                      <span className="font-semibold">-₹{Number(order.discountAmount).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>Shipping</span>
                    <span className="font-semibold text-slate-200">
                      {Number(order.shippingAmount || 0) === 0
                        ? 'FREE'
                        : `₹${Number(order.shippingAmount).toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-black text-white">
                    <span>Total Paid / Payable</span>
                    <span className="text-emerald-400">₹{Number(order.finalAmount || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
