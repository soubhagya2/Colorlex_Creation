import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight, Tag, Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getMediaUrl } from '../services/api';

export default function Cart() {
  const navigate = useNavigate();
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    coupon,
    applyCoupon,
    removeCoupon,
    subtotal,
    discountAmount,
    taxAmount,
    shippingAmount,
    finalTotal,
  } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      setCouponError(err.message || 'Invalid coupon code');
    } finally {
      setApplying(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-black text-white sm:text-3xl">Your Print Cart is Empty</h1>
        <p className="text-xs text-slate-400 sm:text-sm">
          Choose from business cards, banners, photo frames, or custom gifts in our catalog.
        </p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-indigo-500"
        >
          <span>Explore Print Catalog</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          Shopping Cart ({cartItems.length})
        </h1>
        <Link to="/catalog" className="text-xs font-semibold text-purple-400 hover:underline">
          + Add more items
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="space-y-3 lg:col-span-8">
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-lg sm:flex-row sm:items-center sm:p-5"
            >
              <div className="min-w-0 space-y-1.5">
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                  {item.variantSelections?.size && (
                    <span>
                      Size: <strong className="text-slate-200">{item.variantSelections.size}</strong>
                    </span>
                  )}
                  {item.variantSelections?.material && (
                    <span>
                      Material: <strong className="text-slate-200">{item.variantSelections.material}</strong>
                    </span>
                  )}
                  {item.variantSelections?.finish && (
                    <span>
                      Finish: <strong className="text-slate-200">{item.variantSelections.finish}</strong>
                    </span>
                  )}
                </div>
                {item.variantSelections?.referenceDesign?.imageUrl && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-950/30 px-2.5 py-1.5 text-[11px]">
                    <img
                      src={getMediaUrl(item.variantSelections.referenceDesign.imageUrl)}
                      alt={item.variantSelections.referenceDesign.title || 'Reference design'}
                      className="h-7 w-7 shrink-0 rounded-md object-cover border border-purple-500/40"
                    />
                    <span className="text-purple-200">
                      Ref Design:{' '}
                      <strong className="text-white">
                        {item.variantSelections.referenceDesign.title || 'Trending Design'}
                      </strong>
                    </span>
                  </div>
                )}
                {item.variantSelections?.instructions && (
                  <p className="text-[11px] text-slate-400">Note: {item.variantSelections.instructions}</p>
                )}
              </div>

              <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-950 px-1.5 py-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2.5 text-xs font-bold text-white">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded text-slate-400 transition hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="text-right">
                  <span className="block text-lg font-black text-white">₹{item.calculatedPrice?.toFixed(2)}</span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="ml-auto mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="space-y-4 lg:col-span-4">
          <div className="space-y-3 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-lg">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-400">
              <Tag className="h-4 w-4" />
              <span>Promo Code</span>
            </h3>
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <div>
                  <span className="font-bold">{coupon.code}</span> applied
                  <span className="block text-[11px] font-semibold">-₹{discountAmount.toFixed(2)} Discount</span>
                </div>
                <button type="button" onClick={removeCoupon} className="text-xs font-bold text-rose-400 hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. COLORLEX15"
                    className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs uppercase text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
                  >
                    {applying ? '...' : 'Apply'}
                  </button>
                </div>
                {couponError && <p className="text-[11px] text-rose-400">{couponError}</p>}
              </form>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-lg">
            <h3 className="border-b border-slate-800 pb-3 text-sm font-bold text-white">Order Summary</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-400">
                  <span>Coupon Discount</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>18% GST</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Shipping</span>
                <span>
                  {shippingAmount === 0 ? (
                    <strong className="uppercase text-emerald-400">FREE</strong>
                  ) : (
                    `₹${shippingAmount}`
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-lg font-black text-white">
              <span>Total</span>
              <span className="text-purple-300">₹{finalTotal.toFixed(2)}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-indigo-500"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
