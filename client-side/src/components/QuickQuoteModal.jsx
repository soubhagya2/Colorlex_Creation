import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, MessageCircle } from 'lucide-react';
import OptimizedImage from './OptimizedImage';

const WHATSAPP_NUMBER = '917735249873';

const PRODUCTS = [
  { id: 'visiting-card', name: 'Visiting Cards', tag: 'From ₹150', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1796893261/colorlex/products/file_ixcy4a.png' },
  { id: 'custom-mugs', name: 'Custom Mugs', tag: 'From ₹199', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1796401257/colorlex/products/file_i9e87x.png' },
  { id: 't-shirts', name: 'T-Shirts', tag: 'From ₹299', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1796895937/colorlex/products/file_mtnv5q.png' },
  { id: 'photo-frames', name: 'Photo Frames', tag: 'From ₹349', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1798034363/Smiling_Family_Portrait_Shelf_Display.png' },
  { id: 'laser-cutouts', name: 'Laser Cutouts', tag: 'From ₹400', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1796894465/colorlex/trending-designs/file_ouva5a.png' },
  { id: 'banners-flex', name: 'Banners & Flex', tag: 'From ₹180', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1798034696/Custom_Banner_Printing_Showcase.png' },
  { id: 'certificates', name: 'Certificates', tag: 'From ₹20', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1798035217/Elegant_Navy_and_Gold_Certificate_Mockup.png' },
  { id: 'glow-sign-board', name: 'Glow Sign Board', tag: 'From ₹1000', image: 'https://res.cloudinary.com/e5gwgkw9/image/upload/f_auto,q_auto,c_limit,w_480/v1798036679/Glowing_SBI_Bank_Branch_Signboard.png' },
];

export default function QuickQuoteModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState([]); // product ids

  // Open automatically after 5 seconds of entering the page
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // Close on Escape + lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const toggle = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const handleQuote = () => {
    const names = PRODUCTS.filter((p) => selected.includes(p.id)).map((p) => `• ${p.name}`).join('\n');
    const message = `Hello ColorLex! I would like a quick quote for:\n${names}\n\nPlease share pricing and turnaround time.`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm sm:p-4 overscroll-contain"
      onClick={() => setIsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-title"
    >
      <div
        className="relative flex w-full max-w-2xl max-h-[88vh] supports-[height:100dvh]:max-h-[88dvh] sm:max-h-[90vh] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative shrink-0 px-4 pt-3 pb-2.5 sm:px-7 sm:pt-6 sm:pb-3.5">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95 touch-manipulation"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <h2 id="quote-title" className="pr-10 text-lg sm:text-2xl font-extrabold leading-snug text-slate-900">
            What are you looking to print?
          </h2>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-500">
            Pick one or more and get your price on WhatsApp.
          </p>
        </div>

        {/* Product grid (scrolls on small screens) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-3 pt-1 sm:px-7 sm:pb-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {PRODUCTS.map((p) => {
              const on = selected.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={on}
                  className={`relative overflow-hidden rounded-2xl border-2 text-left transition active:scale-[0.98] touch-manipulation ${
                    on ? 'border-orange-500 ring-2 ring-orange-200' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="relative aspect-[3/2] sm:aspect-[4/3] w-full bg-slate-100">
                    <OptimizedImage
                      src={p.image}
                      alt={p.name}
                      width={400}
                      height={300}
                      maxWidth={480}
                      widths={[240, 360, 480]}
                      sizes="(max-width: 640px) 46vw, 180px"
                      className="h-full w-full object-cover"
                    />
                    {on && (
                      <span className="absolute right-1.5 top-1.5 sm:right-2 sm:top-2 flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm">
                        <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-1.5 sm:px-2.5 sm:py-2">
                    <div className="truncate text-[13px] sm:text-sm font-bold leading-tight text-slate-900">
                      {p.name}
                    </div>
                    <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500">{p.tag}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer / CTA */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-7 sm:pt-4 sm:pb-5">
          <button
            type="button"
            onClick={handleQuote}
            disabled={selected.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-white transition hover:bg-orange-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 touch-manipulation"
          >
            <MessageCircle className="h-5 w-5 shrink-0" />
            {selected.length ? `Get a Quick Quote (${selected.length})` : 'Get a Quick Quote'}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="mx-auto mt-2 block px-3 py-1 text-xs sm:text-sm text-slate-500 underline hover:text-slate-700 touch-manipulation"
          >
            Just browsing
          </button>
        </div>
      </div>
    </div>
  );
}