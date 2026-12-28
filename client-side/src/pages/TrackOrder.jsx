import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import {
  Search, Package, Palette, Printer, Truck, CheckCircle2, XCircle,
  Copy, Check, FileText, MessageCircle, AlertCircle, Loader2, X
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, API_BASE_URL, getMediaUrl } from '../services/api';
import OptimizedImage from '../components/OptimizedImage';
import { TrackOrderSkeleton } from '../components/skeletons/Skeleton';

const STEPS = [
  { key: 'Pending', label: 'Order Placed', icon: Package },
  { key: 'Design Review', label: 'Design Review', icon: Palette },
  { key: 'Printing', label: 'In Production', icon: Printer },
  { key: 'Shipped', label: 'Shipped', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: CheckCircle2 }
];

const BADGES = {
  Pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'Design Review': 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  Printing: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  Shipped: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  Delivered: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  Cancelled: 'border-rose-500/30 bg-rose-500/10 text-rose-300'
};

const fmtDate = (v, withTime = false) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return withTime
    ? d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getTotal = (o) => {
  if (!o) return 0;
  if (o.totalAmount != null) return Math.max(0, Number(o.totalAmount || 0) - Number(o.discountAmount || 0) + Number(o.shippingAmount || 0));
  return Number(o.finalAmount || 0);
};

export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orderNumber: paramOrder } = useParams();
  const initialQuery = paramOrder || searchParams.get('order') || '';

  const [query, setQuery] = useState(initialQuery);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [recentOrder, setRecentOrder] = useState(() => {
    try { return localStorage.getItem('colorlex_last_order') || ''; } catch { return ''; }
  });

  const track = useCallback(async (q, updateUrl = true) => {
    const trimmed = String(q || '').trim();
    if (!trimmed) { setError('Enter an Order Number (e.g. CLX-...) or Tracking ID.'); setOrder(null); return; }

    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/orders/track?orderNumber=${encodeURIComponent(trimmed)}`);
      if (!res.success || !res.data) {
        setOrder(null);
        setError(res.message || 'Order not found.');
        return;
      }
      setOrder(res.data);
      if (updateUrl) setSearchParams({ order: res.data.orderNumber }, { replace: true });
      try {
        localStorage.setItem('colorlex_last_order', res.data.orderNumber);
        setRecentOrder(res.data.orderNumber);
      } catch { /* ignore */ }
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Unable to track order right now.');
    } finally {
      setLoading(false);
    }
  }, [setSearchParams]);

  useEffect(() => {
    if (initialQuery) { setQuery(initialQuery); track(initialQuery, false); }
  }, [initialQuery, track]);

  const copyText = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success('Copied');
      setTimeout(() => setCopied(''), 1500);
    } catch { toast.error('Copy failed'); }
  };

  const isCancelled = order?.orderStatus === 'Cancelled';
  const stepIdx = order ? Math.max(0, STEPS.findIndex((s) => s.key === order.orderStatus)) : 0;
  const progress = isCancelled ? 0 : Math.round((stepIdx / (STEPS.length - 1)) * 100);

  return (
    <div className="mx-8 space-y-6 pb-12 pt-8">
      {/* One-liner Search Bar */}
      <div className="mx-auto max-w-4xl space-y-3">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-3 shadow-xl sm:flex-row sm:items-center">
          <h1 className="shrink-0 px-2 text-lg font-black tracking-tight text-white">Track Order</h1>
          <form
            onSubmit={(e) => { e.preventDefault(); track(query, true); }}
            className="flex flex-1 items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Order number (CLX-...) or Tracking ID"
                className="w-full rounded-xl bg-slate-950 py-2.5 pl-9 pr-8 font-mono text-xs text-white placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/60 sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => { setQuery(''); setError(''); }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}
            </button>
          </form>
        </div>

        {recentOrder && recentOrder !== order?.orderNumber && (
          <div className="flex items-center gap-2 px-1 text-xs text-slate-400">
            <span>Recent:</span>
            <button
              type="button"
              onClick={() => { setQuery(recentOrder); track(recentOrder, true); }}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono font-bold text-purple-300 hover:border-purple-500/60"
            >
              {recentOrder}
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Order Details */}
      {loading ? (
        <TrackOrderSkeleton />
      ) : order ? (
        <div className="content-reveal mx-auto max-w-4xl space-y-5">
          {/* Header + Stepper */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-lg font-black text-white">{order.orderNumber}</span>
                <button
                  type="button"
                  onClick={() => copyText(order.orderNumber, 'ord')}
                  className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
                  title="Copy Order Number"
                >
                  {copied === 'ord' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${BADGES[order.orderStatus] || BADGES.Pending}`}>
                  {order.orderStatus}
                </span>
                <span className="text-xs text-slate-400">• {order.customerFirstName} • {fmtDate(order.createdAt)}</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-lg font-black text-emerald-400">₹{getTotal(order).toFixed(2)}</span>
                <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-bold capitalize text-slate-300">
                  {order.paymentStatus || 'pending'}
                </span>
              </div>
            </div>

            {isCancelled ? (
              <div className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                <span>Order cancelled. Contact support if you need help.</span>
              </div>
            ) : (
              <div className="relative">
                <div className="relative hidden sm:block">
                  <div className="absolute left-5 right-5 top-5 h-1 rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-purple-500 to-cyan-400 transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                  <div className="relative grid grid-cols-5 gap-2">
                    {STEPS.map(({ key, label, icon: Icon }, i) => {
                      const done = i < stepIdx || order.orderStatus === 'Delivered';
                      const active = i === stepIdx && order.orderStatus !== 'Delivered';
                      return (
                        <div key={key} className="flex flex-col items-center text-center">
                          <div className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border ${active ? 'border-purple-400 bg-purple-600 text-white ring-4 ring-purple-500/20' : done ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400' : 'border-slate-800 bg-slate-950 text-slate-500'}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className={`mt-2 text-xs font-bold ${active ? 'text-purple-300' : done ? 'text-emerald-300' : 'text-slate-500'}`}>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 sm:hidden">
                  {STEPS.map(({ key, label, icon: Icon }, i) => {
                    const done = i < stepIdx || order.orderStatus === 'Delivered';
                    const active = i === stepIdx && order.orderStatus !== 'Delivered';
                    return (
                      <div key={key} className="flex items-center gap-3">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${active ? 'border-purple-400 bg-purple-600 text-white' : done ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400' : 'border-slate-800 bg-slate-950 text-slate-500'}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className={`text-xs font-bold ${active ? 'text-purple-300' : done ? 'text-emerald-300' : 'text-slate-500'}`}>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Shipment & Items */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-2">
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Courier</span>
                  <span className="font-bold text-white">{order.trackingInfo?.carrier || 'Pending dispatch'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Tracking ID</span>
                  {order.trackingInfo?.trackingNumber ? (
                    <button type="button" onClick={() => copyText(order.trackingInfo.trackingNumber, 'trk')} className="inline-flex items-center gap-1 font-mono font-bold text-cyan-300">
                      <span>{order.trackingInfo.trackingNumber}</span>
                      {copied === 'trk' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                  ) : <span className="text-slate-500">—</span>}
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Est. Delivery</span>
                  <span className="font-semibold text-emerald-300">{order.trackingInfo?.estimatedDelivery || '2–4 Business Days'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Destination</span>
                  <span className="font-semibold text-white">
                    {[order.shippingDestination?.city, order.shippingDestination?.state].filter(Boolean).join(', ') || 'India'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.open(`${API_BASE_URL}/orders/${order._id}/invoice`, '_blank')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  <FileText className="h-3.5 w-3.5 text-purple-400" />
                  <span>Invoice</span>
                </button>
                <a
                  href={`https://wa.me/917735249873?text=${encodeURIComponent(`Hi ColorLex, help with order ${order.orderNumber} (${order.orderStatus}).`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Support</span>
                </a>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 lg:col-span-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400">Items ({order.items?.length || 0})</span>
                <Link to="/catalog" className="font-bold text-purple-400 hover:text-purple-300">Order Again &rarr;</Link>
              </div>

              <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/70">
                {order.items?.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 p-3 text-xs">
                    <div className="flex items-center gap-3">
                      {item.image ? (
                        <OptimizedImage
                          src={item.image}
                          alt={item.title}
                          width={40}
                          height={40}
                          maxWidth={120}
                          widths={[80, 120]}
                          sizes="40px"
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-slate-500">
                          <Printer className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {[item.variantSelections?.size, item.variantSelections?.material, item.variantSelections?.finish, `${item.quantity} pcs`].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-white">₹{Number(item.calculatedPrice || 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal</span>
                  <span className="text-slate-200">₹{Number(order.totalAmount || 0).toFixed(2)}</span>
                </div>
                {Number(order.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span>-₹{Number(order.discountAmount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span className="text-slate-200">{Number(order.shippingAmount || 0) === 0 ? 'FREE' : `₹${Number(order.shippingAmount).toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 text-sm font-black text-white">
                  <span>Total</span>
                  <span className="text-emerald-400">₹{getTotal(order).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
