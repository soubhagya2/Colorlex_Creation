import React, { useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
  User,
  Wallet,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, getMediaUrl } from '../services/api';

const PAYMENT_OPTIONS = [
  {
    value: 'cod',
    title: 'Cash on Delivery',
    sub: 'Pay when your order is delivered or picked up',
    icon: Wallet,
  },
  {
    value: 'upi',
    title: 'UPI (GPay / PhonePe / Paytm)',
    sub: 'Fast payment via any UPI app',
    icon: Smartphone,
  },
  {
    value: 'razorpay_mock',
    title: 'Card / Netbanking',
    sub: 'Credit, debit card or bank transfer',
    icon: CreditCard,
  },
];

const STUDIO_ADDRESS = {
  street: 'Studio Pickup — Kantabania, Genguti, Kuruda',
  city: 'Baleshwar',
  state: 'Odisha',
  zipCode: '756056',
  country: 'India',
};

const INPUT_CLS =
  'w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 transition focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm';

const PANEL_CLS = 'rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl sm:rounded-3xl sm:p-6';

const loadSavedInfo = () => {
  try {
    const raw = localStorage.getItem('colorlex_checkout_info');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems, coupon: cartCoupon, applyCoupon, removeCoupon, clearCart } = useCart();
  const { user } = useAuth();

  const directItem = location.state?.directItem || null;
  const orderItems = useMemo(
    () => (directItem ? [directItem] : cartItems),
    [directItem, cartItems]
  );

  const saved = useMemo(() => loadSavedInfo(), []);

  const [deliveryType, setDeliveryType] = useState('delivery'); // 'delivery' | 'pickup'
  const [contactInfo, setContactInfo] = useState({
    name: user?.name || saved?.name || '',
    phone: user?.phone || saved?.phone || '',
    email: user?.email || saved?.email || '',
  });
  const [shippingAddress, setShippingAddress] = useState({
    street: user?.addresses?.[0]?.street || saved?.street || '',
    city: user?.addresses?.[0]?.city || saved?.city || '',
    state: user?.addresses?.[0]?.state || saved?.state || '',
    zipCode: user?.addresses?.[0]?.zipCode || saved?.zipCode || '',
    country: 'India',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');

  // Promo code state (works for both Cart and Instant Order)
  const [showPromo, setShowPromo] = useState(Boolean(cartCoupon && !directItem));
  const [promoCode, setPromoCode] = useState('');
  const [directCoupon, setDirectCoupon] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [applyingPromo, setApplyingPromo] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);

  const activeCoupon = directItem ? directCoupon : cartCoupon;
  const subtotal = orderItems.reduce((sum, item) => sum + (item.calculatedPrice || 0), 0);
  const discountAmount = activeCoupon?.calculatedDiscount || 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxableAmount * 0.18;
  const shippingAmount = deliveryType === 'pickup' || subtotal > 2000 || subtotal === 0 ? 0 : 150;
  const finalTotal = Math.max(0, taxableAmount + taxAmount + shippingAmount);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    setPromoError('');
    const code = promoCode.trim().toUpperCase();
    if (!code) return;

    setApplyingPromo(true);
    try {
      if (directItem) {
        const res = await apiFetch('/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code, cartTotal: subtotal }),
        });
        if (res.success) {
          setDirectCoupon(res.data);
          setPromoCode('');
        }
      } else {
        await applyCoupon(code);
        setPromoCode('');
      }
    } catch (err) {
      setPromoError(err.message || 'Invalid promo code');
    } finally {
      setApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    if (directItem) setDirectCoupon(null);
    else removeCoupon();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setProcessing(true);

    const addressPayload = deliveryType === 'pickup' ? STUDIO_ADDRESS : shippingAddress;

    try {
      localStorage.setItem(
        'colorlex_checkout_info',
        JSON.stringify({
          name: contactInfo.name,
          phone: contactInfo.phone,
          email: contactInfo.email,
          ...shippingAddress,
        })
      );
    } catch {
      // ignore storage errors
    }

    try {
      const payload = {
        items: orderItems,
        shippingAddress: addressPayload,
        deliveryType,
        paymentMethod,
        couponCode: activeCoupon?.code || '',
        guestInfo: user ? undefined : contactInfo,
      };
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.success) {
        setCompletedOrder(res.data);
        if (!directItem) clearCart();
      }
    } catch (err) {
      setError(err.message || 'Could not place order. Please try again or order on WhatsApp.');
    } finally {
      setProcessing(false);
    }
  };

  const whatsappFallbackUrl = () => {
    const lines = orderItems
      .map((i) => {
        const ref = i.variantSelections?.referenceDesign;
        const refPart = ref?.imageUrl
          ? ` | Ref: ${ref.title || 'Trending Design'} (${getMediaUrl(ref.imageUrl)})`
          : '';
        return `• ${i.title} x${i.quantity} (₹${i.calculatedPrice?.toFixed(0)})${refPart}`;
      })
      .join('\n');
    const addr =
      deliveryType === 'pickup'
        ? 'Studio Pickup (Kuruda, Baleshwar)'
        : `${shippingAddress.street}, ${shippingAddress.city}, ${shippingAddress.state} ${shippingAddress.zipCode}`;
    const msg =
      `Hello ColorLex! I'd like to place an order:\n${lines}\n\n` +
      `Total (incl. GST & shipping): ₹${finalTotal.toFixed(2)}\n` +
      `Name: ${contactInfo.name || user?.name || 'Customer'}\n` +
      `Phone: ${contactInfo.phone || user?.phone || ''}\n` +
      `Delivery: ${addr}\n` +
      `Payment: ${paymentMethod.toUpperCase()}`;
    return `https://wa.me/917735249873?text=${encodeURIComponent(msg)}`;
  };

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-white sm:text-3xl">Order Placed Successfully!</h1>
          <p className="text-xs text-slate-300 sm:text-sm">
            Thank you for choosing ColorLex Creation. Your order number is{' '}
            <strong className="font-mono text-base text-purple-300">{completedOrder.orderNumber}</strong>.
          </p>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-left text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Total Amount</span>
            <span className="font-bold text-emerald-400">₹{completedOrder.finalAmount?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Payment Method</span>
            <span className="font-semibold uppercase text-white">
              {completedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : completedOrder.paymentMethod}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Order Status</span>
            <span className="font-bold text-amber-400">{completedOrder.orderStatus || 'Pending'}</span>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-indigo-500"
          >
            Track Order
          </button>
          <Link
            to="/catalog"
            className="rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-bold text-slate-200 transition hover:bg-slate-800"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (orderItems.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-black text-white">No Items to Order Yet</h1>
        <p className="text-xs text-slate-400 sm:text-sm">
          Pick a product from our catalog and tap Order Now for quick 1-step checkout.
        </p>
        <Link
          to="/catalog"
          className="inline-flex items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-500"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Quick Checkout</h1>
          <p className="mt-0.5 text-xs text-slate-400">Complete your order in one quick step.</p>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Simple 1-Step Details */}
        <div className="space-y-4 lg:col-span-7">
          {/* Delivery vs Studio Pickup */}
          <div className={PANEL_CLS}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Delivery Option</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryType('delivery')}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                  deliveryType === 'delivery'
                    ? 'border-purple-500 bg-purple-600/15 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Truck className="h-4 w-4 shrink-0 text-purple-400" />
                <div>
                  <span className="block text-xs font-bold">Home Delivery</span>
                  <span className="block text-[11px] text-slate-400">
                    {subtotal > 2000 ? 'Free shipping' : '₹150 (Free above ₹2,000)'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryType('pickup')}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                  deliveryType === 'pickup'
                    ? 'border-purple-500 bg-purple-600/15 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <span className="block text-xs font-bold">Studio Pickup (Free)</span>
                  <span className="block text-[11px] text-slate-400">Kuruda, Baleshwar, Odisha</span>
                </div>
              </button>
            </div>
          </div>

          {/* Contact + Address */}
          <div className={`${PANEL_CLS} space-y-4`}>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <User className="h-4 w-4 text-purple-400" />
              <span>Your Contact {deliveryType === 'delivery' ? '& Address' : 'Details'}</span>
            </h2>

            {user ? (
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-white">{user.name}</span>
                  <span className="ml-2 text-slate-400">{user.phone || user.email}</span>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-emerald-400">Signed in</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={contactInfo.name}
                  onChange={(e) => setContactInfo({ ...contactInfo, name: e.target.value })}
                  placeholder="Full Name *"
                  aria-label="Full Name"
                  className={INPUT_CLS}
                />
                <input
                  type="tel"
                  required
                  value={contactInfo.phone}
                  onChange={(e) => setContactInfo({ ...contactInfo, phone: e.target.value })}
                  placeholder="Phone / WhatsApp Number *"
                  aria-label="Phone Number"
                  className={INPUT_CLS}
                />
                <input
                  type="email"
                  value={contactInfo.email}
                  onChange={(e) => setContactInfo({ ...contactInfo, email: e.target.value })}
                  placeholder="Email (optional, for invoice/updates)"
                  aria-label="Email Address"
                  className={`${INPUT_CLS} sm:col-span-2`}
                />
              </div>
            )}

            {deliveryType === 'delivery' && (
              <div className="space-y-3 border-t border-slate-800/80 pt-3">
                <input
                  type="text"
                  required
                  value={shippingAddress.street}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                  placeholder="Full Address (House No., Street, Area) *"
                  aria-label="Street Address"
                  className={INPUT_CLS}
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={shippingAddress.city}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                    placeholder="City *"
                    aria-label="City"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    required
                    value={shippingAddress.state}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                    placeholder="State *"
                    aria-label="State"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    required
                    value={shippingAddress.zipCode}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, zipCode: e.target.value })}
                    placeholder="PIN Code *"
                    aria-label="PIN Code"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className={`${PANEL_CLS} space-y-3`}>
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <CreditCard className="h-4 w-4 text-purple-400" />
              <span>Payment Method</span>
            </h2>
            <div className="space-y-2">
              {PAYMENT_OPTIONS.map(({ value, title, sub, icon: Icon }) => {
                const selected = paymentMethod === value;
                return (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-purple-500 bg-purple-600/15'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        value={value}
                        checked={selected}
                        onChange={() => setPaymentMethod(value)}
                        className="accent-purple-500"
                      />
                      <Icon className={`h-4 w-4 shrink-0 ${selected ? 'text-purple-400' : 'text-slate-400'}`} />
                      <div>
                        <span className="block text-xs font-bold text-white">{title}</span>
                        <span className="block text-[11px] text-slate-400">{sub}</span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Order Summary & Submit */}
        <div className="lg:col-span-5">
          <div className={`${PANEL_CLS} space-y-4 lg:sticky lg:top-24`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-white">
                Order Summary ({orderItems.length} {orderItems.length === 1 ? 'item' : 'items'})
              </h2>
              {directItem?.slug && (
                <Link
                  to={`/product/${directItem.slug}`}
                  className="text-xs font-semibold text-purple-400 hover:underline"
                >
                  Change options
                </Link>
              )}
            </div>

            <div className="max-h-52 space-y-3 overflow-y-auto pr-1">
              {orderItems.map((item, idx) => (
                <div key={item.id || idx} className="flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-1">
                    <span className="block truncate font-bold text-white">{item.title}</span>
                    <span className="block text-[11px] text-slate-400">
                      Qty: {item.quantity}
                      {item.variantSelections?.size ? ` • ${item.variantSelections.size}` : ''}
                    </span>
                    {item.variantSelections?.referenceDesign?.imageUrl && (
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-950/30 px-2 py-1 text-[10px] text-purple-200">
                        <img
                          src={getMediaUrl(item.variantSelections.referenceDesign.imageUrl)}
                          alt={item.variantSelections.referenceDesign.title || 'Reference design'}
                          className="h-5 w-5 shrink-0 rounded object-cover"
                        />
                        <span className="truncate">
                          Ref: {item.variantSelections.referenceDesign.title || 'Trending Design'}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 font-bold text-white">₹{item.calculatedPrice?.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Optional Promo Code */}
            <div className="border-t border-slate-800 pt-3">
              {activeCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <span>
                    Code <strong>{activeCoupon.code}</strong> (-₹{discountAmount.toFixed(2)})
                  </span>
                  <button type="button" onClick={handleRemovePromo} className="font-bold text-rose-400 hover:underline">
                    Remove
                  </button>
                </div>
              ) : showPromo ? (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="Promo code (e.g. COLORLEX15)"
                      className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs uppercase text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={applyingPromo}
                      onClick={handleApplyPromo}
                      className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-600 disabled:opacity-50"
                    >
                      {applyingPromo ? '...' : 'Apply'}
                    </button>
                  </div>
                  {promoError && <p className="text-[11px] text-rose-400">{promoError}</p>}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPromo(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-400 hover:text-purple-300"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Have a promo code?</span>
                </button>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-1.5 border-t border-slate-800 pt-3 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-400">
                  <span>Promo Discount</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>18% GST</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{deliveryType === 'pickup' ? 'Studio Pickup' : 'Shipping'}</span>
                <span className={shippingAmount === 0 ? 'font-bold text-emerald-400' : ''}>
                  {shippingAmount === 0 ? 'FREE' : `₹${shippingAmount}`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-lg font-black text-white">
              <span>Total</span>
              <span className="text-purple-300">₹{finalTotal.toFixed(2)}</span>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{processing ? 'Placing Order...' : `Place Order • ₹${finalTotal.toFixed(2)}`}</span>
            </button>

            <a
              href={whatsappFallbackUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Prefer WhatsApp? Order on Chat</span>
            </a>
          </div>
        </div>
      </form>
    </div>
  );
}
