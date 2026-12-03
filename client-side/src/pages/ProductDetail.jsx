import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles, Upload, ShoppingBag, Layers, Star, CheckCircle2, ShieldCheck, Truck,
  MessageCircle, Eye, ArrowRight, ThumbsUp, ChevronLeft, ChevronRight, Zap, Minus, Plus, Check,
  ZoomIn, X
} from 'lucide-react';
import { apiFetch, API_BASE_URL, getMediaUrl } from '../services/api';
import { useCart } from '../context/CartContext';

/* Same shared horizontal margin as Home and Footer. */
const SECTION = 'mx-3 sm:mx-6 lg:mx-8';

/* Shared look for selectable option pills */
const optionClass = (selected) =>
  `rounded-xl border text-left transition-all ${
    selected
      ? 'border-purple-500 bg-purple-600/20 text-white shadow-sm shadow-purple-600/20'
      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
  }`;

const PANEL = 'rounded-3xl border border-slate-800/90 bg-slate-900/70 shadow-xl';
const LABEL = 'block text-xs font-bold uppercase tracking-wider text-slate-300';

// Default rich product data fallback for instant load of photo-frame-printing
const PHOTO_FRAME_SEED = {
  _id: 'prod_photo_frame_01',
  name: 'Premium Handcrafted Photo Frames',
  slug: 'photo-frame-printing',
  sku: 'CLX-PH-004',
  category: { name: 'Photo Printing', slug: 'photo-printing' },
  description:
    'Transform your cherished memories into museum-grade framed artwork. Featuring crystal-clear shatterproof acrylic glass, precision-cut wooden frames, and 300 DPI archival luster photo printing. Perfect for wall galleries, tabletop displays, and memorable gifts.',
  images: [
    '/images/banner-6.png',
    'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80'
  ],
  isFeatured: true,
  isBestSeller: true,
  basePrice: 299,
  variants: {
    sizes: [
      { name: '4" x 6" (Desk / Tabletop)', priceModifier: 0, dimensions: '10 x 15 cm' },
      { name: '5" x 7" (Classic Portrait)', priceModifier: 100, dimensions: '13 x 18 cm' },
      { name: '6" x 8" (Compact Wall/Desk)', priceModifier: 180, dimensions: '15 x 20 cm' },
      { name: '8" x 10" (Standard Wall Frame)', priceModifier: 300, dimensions: '20 x 25 cm' },
      { name: '10" x 12" (Showcase Portrait)', priceModifier: 450, dimensions: '25 x 30 cm' },
      { name: '12" x 16" (Large Gallery Frame)', priceModifier: 700, dimensions: '30 x 40 cm' }
    ],
    materials: [
      { name: 'Matte Charcoal Black Wood', priceModifier: 0, colorCode: '#1e293b' },
      { name: 'Warm Teak Natural Oak', priceModifier: 50, colorCode: '#b45309' },
      { name: 'Pure Gallery White', priceModifier: 30, colorCode: '#f8fafc' },
      { name: 'Luxury Royal Walnut', priceModifier: 80, colorCode: '#451a03' },
      { name: 'Modern Floating Acrylic', priceModifier: 150, colorCode: '#38bdf8' }
    ],
    finishes: [
      { name: 'Ultra-HD Glossy + Crystal Glass', priceModifier: 0, desc: 'Vibrant punchy colors with high-gloss reflection' },
      { name: 'Velvet Matte + Anti-Glare Glass', priceModifier: 60, desc: 'Soft-touch glare-free viewing under any indoor light' },
      { name: 'Textured Canvas Print (Framed)', priceModifier: 120, desc: 'Museum cotton canvas with deep rich texture' }
    ]
  },
  bulkPricing: [
    { minQty: 1, discountPercentage: 0, pricePerUnit: 299 },
    { minQty: 2, discountPercentage: 10, pricePerUnit: 269 },
    { minQty: 3, discountPercentage: 15, pricePerUnit: 254 },
    { minQty: 5, discountPercentage: 20, pricePerUnit: 239 },
    { minQty: 10, discountPercentage: 30, pricePerUnit: 209 }
  ],
  turnaroundOptions: [
    { name: 'Standard Delivery (2-3 Business Days)', extraFee: 0, estimatedDays: '2-3 Days' },
    { name: 'Express Rush Delivery (24 Hours)', extraFee: 149, estimatedDays: '1 Day' }
  ],
  specifications: [
    { key: 'Frame Profile', value: '1-Inch Solid Eco-Wood with Precision Mitered Corners' },
    { key: 'Front Protection', value: '2mm Shatter-Resistant Anti-Glare Acrylic Glass' },
    { key: 'Print Paper', value: '300 DPI 280 GSM Archival Luster Photo Paper' },
    { key: 'Backing System', value: 'MDF Back with Kickstand & Dual Hanging Hooks' },
    { key: 'Orientation', value: 'Supports both Horizontal & Vertical Display' },
    { key: 'Packaging', value: 'Shock-Absorbing Multi-Layer Bubble Wrap in Heavy Box' }
  ],
  rating: 4.9,
  reviewCount: 128,
  reviews: [
    { id: 'rev_1', author: 'Aarav Mehta', rating: 5, date: '2 days ago', verified: true, sizePurchased: '12" x 16" (Large Gallery Frame)', framePurchased: 'Warm Teak Natural Oak', comment: 'The frame quality exceeded my expectations! The teak wood texture is rich, and the 300 DPI print clarity brought our wedding photo to life. Highly recommend ColorLex!' },
    { id: 'rev_2', author: 'Sneha Patel', rating: 5, date: '1 week ago', verified: true, sizePurchased: '8" x 10" (Standard Wall Frame)', framePurchased: 'Matte Charcoal Black Wood', comment: 'Ordered via WhatsApp because I needed help resizing and retouching an old family portrait. The ColorLex design team sent me a digital proof within 2 hours. Super impressed!' },
    { id: 'rev_3', author: 'Vikram Sengupta', rating: 5, date: '2 weeks ago', verified: true, sizePurchased: '5" x 7" (Classic Portrait)', framePurchased: 'Pure Gallery White', comment: 'Bought 3 frames as gifts. Packed extremely securely, zero scratches on the glass. Anti-glare finish looks very premium on my desk.' },
    { id: 'rev_4', author: 'Ananya Sharma', rating: 5, date: '3 weeks ago', verified: true, sizePurchased: '10" x 12" (Showcase Portrait)', framePurchased: 'Luxury Royal Walnut', comment: 'Sturdy build and the matte finish looks gorgeous against our gallery wall. The WhatsApp design support for proof approval was flawless.' }
  ]
};

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Variant selections
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [selectedFinish, setSelectedFinish] = useState('');
  const [selectedTurnaround, setSelectedTurnaround] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Artwork & Design
  const [artworkOption, setArtworkOption] = useState('we_make_design'); // 'upload' | 'we_make_design'
  const [artworkFileUrl, setArtworkFileUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [galleryPreviewIdx, setGalleryPreviewIdx] = useState(null);
  const [addedToCart, setAddedToCart] = useState(false);

  const [priceCalculation, setPriceCalculation] = useState(null);
  const [suggestedProducts, setSuggestedProducts] = useState([]);
  const suggestionsRef = useRef(null);

  const initProductData = (prod) => {
    setProduct(prod);
    setSelectedSize(prod.variants?.sizes?.[0]?.name || '');
    setSelectedMaterial(prod.variants?.materials?.[0]?.name || '');
    setSelectedFinish(prod.variants?.finishes?.[0]?.name || '');
    setSelectedTurnaround(prod.turnaroundOptions?.[0]?.name || '');
    setQuantity(1);
    setActiveImageIdx(0);
    setGalleryPreviewIdx(null);
    setAddedToCart(false);
  };

  // Fetch product, falling back to seed data only for the photo frame slug
  useEffect(() => {
    let cancelled = false;
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`/products/${slug}`);
        if (cancelled) return;
        if (res?.success && res.data) initProductData(res.data);
        else if (slug === PHOTO_FRAME_SEED.slug) initProductData(PHOTO_FRAME_SEED);
        else setProduct(null);
      } catch (err) {
        if (cancelled) return;
        if (slug === PHOTO_FRAME_SEED.slug) initProductData(PHOTO_FRAME_SEED);
        else setProduct(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchProduct();
    return () => { cancelled = true; };
  }, [slug]);

  // Live price calculation (matches backend priceCalculator.js)
  useEffect(() => {
    if (!product) return;

    const basePrice = product.basePrice || 299;
    const sizeMod = product.variants?.sizes?.find((s) => s.name === selectedSize)?.priceModifier || 0;
    const matMod = product.variants?.materials?.find((m) => m.name === selectedMaterial)?.priceModifier || 0;
    const finMod = product.variants?.finishes?.find((f) => f.name === selectedFinish)?.priceModifier || 0;
    const turnFee = product.turnaroundOptions?.find((t) => t.name === selectedTurnaround)?.extraFee || 0;

    const unitBase = basePrice + sizeMod + matMod + finMod;

    let discountPct = 0;
    let customPricePerUnit = null;
    if (product.bulkPricing?.length > 0) {
      const sorted = [...product.bulkPricing].sort((a, b) => b.minQty - a.minQty);
      const match = sorted.find((t) => quantity >= t.minQty);
      if (match) {
        if (match.pricePerUnit && match.pricePerUnit > 0) {
          customPricePerUnit = match.pricePerUnit;
        } else if (match.discountPercentage) {
          discountPct = match.discountPercentage;
        }
      }
    }

    const discountedUnit =
      customPricePerUnit !== null
        ? customPricePerUnit + sizeMod + matMod + finMod
        : unitBase * (1 - discountPct / 100);
    const subtotal = Math.max(0.1, discountedUnit) * quantity;

    setPriceCalculation({
      rawUnitPrice: Number(unitBase.toFixed(2)),
      finalUnitPrice: Number(discountedUnit.toFixed(2)),
      discountPercentage: discountPct,
      turnaroundFee: turnFee,
      subtotal: Number(subtotal.toFixed(2)),
      totalPrice: Number((subtotal + turnFee).toFixed(2))
    });
  }, [product, selectedSize, selectedMaterial, selectedFinish, selectedTurnaround, quantity]);

  // Fetch suggested products
  useEffect(() => {
    if (!product) return;
    let cancelled = false;

    const fetchSuggestions = async () => {
      try {
        const res = await apiFetch('/products');
        if (cancelled || !res?.success || !Array.isArray(res.data)) return;

        const catId = (p) => (typeof p.category === 'object' ? p.category?._id : p.category);
        const currentCatId = catId(product);
        const isSame = (p) => catId(p) && currentCatId && catId(p).toString() === currentCatId.toString();

        const others = res.data.filter((p) => p._id !== product._id && p.slug !== product.slug);
        setSuggestedProducts([...others.filter(isSame), ...others.filter((p) => !isSame(p))].slice(0, 6));
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      }
    };

    fetchSuggestions();
    return () => { cancelled = true; };
  }, [product]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setUploadedFileName(file.name);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE_URL}/upload`, { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data?.success && data.fileUrl) {
        setArtworkFileUrl(data.fileUrl);
      } else {
        setArtworkFileUrl(file.name);
      }
    } catch {
      setArtworkFileUrl(file.name);
    } finally {
      setUploadingFile(false);
    }
  };

  const productImages = useMemo(() => {
    const list = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
    return list.length > 0 ? list : ['/images/banner-6.png'];
  }, [product]);

  const safeActiveImageIdx = activeImageIdx < productImages.length ? activeImageIdx : 0;
  const activeImageSrc = getMediaUrl(productImages[safeActiveImageIdx]) || '/images/banner-6.png';

  const stepActiveImage = (delta) => {
    if (productImages.length <= 1) return;
    setActiveImageIdx((idx) => {
      const current = idx < productImages.length ? idx : 0;
      return (current + delta + productImages.length) % productImages.length;
    });
  };

  const referenceImages = useMemo(() => {
    const list = Array.isArray(product?.trendingDesigns) ? product.trendingDesigns : [];
    return list
      .filter((d) => d && d.isActive !== false && typeof d.imageUrl === 'string' && d.imageUrl.trim())
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }, [product]);

  useEffect(() => {
    if (galleryPreviewIdx === null || referenceImages.length === 0) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setGalleryPreviewIdx(null);
      } else if (e.key === 'ArrowLeft') {
        setGalleryPreviewIdx((idx) =>
          idx === null ? null : (idx - 1 + referenceImages.length) % referenceImages.length
        );
      } else if (e.key === 'ArrowRight') {
        setGalleryPreviewIdx((idx) =>
          idx === null ? null : (idx + 1) % referenceImages.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [galleryPreviewIdx, referenceImages.length]);

  const buildOrderItem = () => ({
    product: product._id,
    slug: product.slug,
    title: product.name,
    image: getMediaUrl(product.images?.[0]) || '',
    variantSelections: {
      size: selectedSize,
      material: selectedMaterial,
      finish: selectedFinish,
      turnaround: selectedTurnaround,
      artworkMode: artworkOption,
      instructions: customInstructions.trim()
    },
    quantity,
    unitPrice: priceCalculation.finalUnitPrice,
    calculatedPrice: priceCalculation.totalPrice,
    artworkUrl: artworkOption === 'upload' ? artworkFileUrl : 'COLORLEX_IN_HOUSE_DESIGN'
  });

  const handleOrderNow = () => {
    if (!product || !priceCalculation) return;
    navigate('/checkout', { state: { directItem: buildOrderItem() } });
  };

  const handleAddToCart = () => {
    if (!product || !priceCalculation) return;
    addToCart(buildOrderItem());
    setAddedToCart(true);
  };

  const handleWhatsAppDesignOrder = () => {
    const phone = '917735249873';
    const noteLine = customInstructions.trim() ? `\n• Note: ${customInstructions.trim()}` : '';
    const message = encodeURIComponent(
      `👋 Hello ColorLex Creation!\n\nI want to order: *${product.name}*\n` +
        (selectedSize ? `• Size: ${selectedSize}\n` : '') +
        (selectedMaterial ? `• Material: ${selectedMaterial}\n` : '') +
        (selectedFinish ? `• Finish: ${selectedFinish}\n` : '') +
        `• Quantity: ${quantity} Unit(s)\n` +
        `• Estimated Price: ₹${priceCalculation?.totalPrice || product.basePrice}` +
        noteLine +
        `\n\nPlease help me complete this order!`
    );
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  if (loading) {
    return (
      <div className={`${SECTION} space-y-3 py-24 text-center text-slate-400`}>
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
        <p className="text-sm font-semibold">Loading product configurator...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={`${SECTION} space-y-4 py-24 text-center text-slate-400`}>
        <h2 className="text-xl font-bold text-white">Product Not Found</h2>
        <Link to="/catalog" className="inline-block text-sm font-semibold text-purple-400 underline">
          Return to Print Catalog
        </Link>
      </div>
    );
  }

  const reviews = product.reviews || PHOTO_FRAME_SEED.reviews;
  const isPhotoFrame =
    product.slug === 'photo-frame-printing' || product.category?.slug === 'photo-printing';
  const presetQuantities =
    product.bulkPricing?.length > 1
      ? product.bulkPricing.map((t) => t.minQty).filter((q, idx, arr) => q > 0 && arr.indexOf(q) === idx).slice(0, 4)
      : [1, 2, 5, 10];

  return (
    <div className="space-y-6 pb-8 pt-6 sm:space-y-8 sm:pt-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className={`${SECTION} flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-400`}
      >
        <Link to="/" className="shrink-0 transition-colors hover:text-white">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <Link to="/catalog" className="shrink-0 transition-colors hover:text-white">Catalog</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="min-w-0 truncate text-purple-400">{product.name}</span>
      </nav>

      {/* Main configurator grid */}
      <section className={`${SECTION} grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10`}>
        {/* Left: gallery & specs */}
        <div className="space-y-5 sm:space-y-6 lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gray-300 shadow-2xl">
            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gray-300">
              <img
                src={activeImageSrc}
                alt={product.name}
                className="h-full w-full object-contain"
              />

              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span className="rounded-lg bg-purple-600/90 px-2.5 py-1 text-[9px] font-black uppercase text-white shadow-md backdrop-blur-md sm:text-[10px]">
                  {product.category?.name || 'Custom Print'}
                </span>
                <span className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-[9px] font-black uppercase text-white shadow-md sm:text-[10px]">
                  300 DPI CMYK Print
                </span>
              </div>

              {productImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous product image"
                    onClick={() => stepActiveImage(-1)}
                    className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-white shadow-lg backdrop-blur-sm transition hover:border-purple-500 hover:bg-purple-600 sm:h-9 sm:w-9"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next product image"
                    onClick={() => stepActiveImage(1)}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-white shadow-lg backdrop-blur-sm transition hover:border-purple-500 hover:bg-purple-600 sm:h-9 sm:w-9"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {productImages.length > 1 && (
            <div className="space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Sample Views
              </span>
              <div className="grid grid-cols-4 gap-2.5">
                {productImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border-2 bg-gray-300 transition-all ${
                      safeActiveImageIdx === idx
                        ? 'border-purple-500 shadow-md shadow-purple-500/30'
                        : 'border-slate-700 opacity-85 hover:border-slate-500 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={getMediaUrl(imgUrl)}
                      alt={`Sample ${idx + 1}`}
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.specifications?.length > 0 && (
            <div className={`${PANEL} space-y-3 p-4 sm:p-5`}>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Layers className="h-4 w-4 text-purple-400" />
                <span>Specifications & Materials</span>
              </h3>
              <div className="divide-y divide-slate-800/80 text-xs">
                {product.specifications.map((sp, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between sm:gap-3">
                    <span className="shrink-0 text-slate-400">{sp.key}</span>
                    <span className="font-semibold text-slate-200 sm:text-right">{sp.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 text-xs min-[400px]:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-slate-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Free Digital Proof</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-slate-300">
              <Truck className="h-4 w-4 shrink-0 text-purple-400" />
              <span>Safe Transit Packing</span>
            </div>
          </div>
        </div>

        {/* Right: title & simplified order box */}
        <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-xs font-bold text-white">{product.rating || 4.9}</span>
              <span className="text-xs text-slate-400">({product.reviewCount || 128} verified reviews)</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">{product.name}</h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">{product.description}</p>
          </div>

          <div className={`${PANEL} space-y-5 p-4 sm:p-6`}>
            {/* Live Price Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Estimated Total
                </span>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-2xl font-black text-white sm:text-3xl">
                    ₹{priceCalculation?.totalPrice ?? product.basePrice}
                  </span>
                  {priceCalculation && (
                    <span className="text-xs font-medium text-slate-400">
                      (₹{priceCalculation.finalUnitPrice} / unit)
                    </span>
                  )}
                </div>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                Free proof before print
              </span>
            </div>

            {/* Size */}
            {product.variants?.sizes?.length > 0 && (
              <div className="space-y-2">
                <span className={LABEL}>Size</span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.sizes.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setSelectedSize(s.name)}
                      className={`${optionClass(selectedSize === s.name)} px-3 py-2 text-xs`}
                    >
                      <span className="font-bold">{s.name}</span>
                      {s.priceModifier > 0 && (
                        <span className="ml-1.5 text-[11px] font-semibold text-purple-400">+₹{s.priceModifier}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Material */}
            {product.variants?.materials?.length > 0 && (
              <div className="space-y-2">
                <span className={LABEL}>Material</span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.materials.map((m) => (
                    <button
                      key={m.name}
                      type="button"
                      onClick={() => setSelectedMaterial(m.name)}
                      className={`${optionClass(selectedMaterial === m.name)} inline-flex items-center gap-2 px-3 py-2 text-xs`}
                    >
                      {m.colorCode && (
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: m.colorCode }}
                        />
                      )}
                      <span className="font-bold">{m.name}</span>
                      {m.priceModifier !== 0 && (
                        <span className="text-[11px] font-semibold text-purple-400">
                          {m.priceModifier > 0 ? `+₹${m.priceModifier}` : `-₹${Math.abs(m.priceModifier)}`}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Finish */}
            {product.variants?.finishes?.length > 0 && (
              <div className="space-y-2">
                <span className={LABEL}>Finish</span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.finishes.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => setSelectedFinish(f.name)}
                      className={`${optionClass(selectedFinish === f.name)} px-3 py-2 text-xs`}
                    >
                      <span className="font-bold">{f.name}</span>
                      {f.priceModifier > 0 && (
                        <span className="ml-1.5 text-[11px] font-semibold text-purple-400">+₹{f.priceModifier}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Delivery Speed */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={LABEL}>Quantity</span>
                  {priceCalculation?.discountPercentage > 0 && (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      {priceCalculation.discountPercentage}% Bulk Off
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-950/70">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:text-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      aria-label="Quantity"
                      value={quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setQuantity(Number.isNaN(val) || val < 1 ? 1 : val);
                      }}
                      className="w-14 bg-transparent text-center text-xs font-extrabold text-white focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {presetQuantities.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setQuantity(qty)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                          quantity === qty
                            ? 'border-purple-500 bg-purple-600 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {qty}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {product.turnaroundOptions?.length > 1 && (
                <div className="space-y-2">
                  <span className={LABEL}>Delivery Speed</span>
                  <div className="flex flex-wrap gap-2">
                    {product.turnaroundOptions.map((t) => (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => setSelectedTurnaround(t.name)}
                        className={`${optionClass(selectedTurnaround === t.name)} px-3 py-2 text-xs`}
                      >
                        <span className="font-bold">{t.estimatedDays || t.name}</span>
                        <span className="ml-1.5 text-[11px] font-semibold text-purple-400">
                          {t.extraFee > 0 ? `+₹${t.extraFee}` : 'Free'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Design & Optional Note */}
            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={LABEL}>Design / Artwork</span>
                <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
                  <button
                    type="button"
                    onClick={() => setArtworkOption('we_make_design')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      artworkOption === 'we_make_design'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>We Design It</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setArtworkOption('upload')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      artworkOption === 'upload'
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload File</span>
                  </button>
                </div>
              </div>

              {artworkOption === 'upload' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5">
                  <input
                    type="file"
                    id="artwork-input"
                    accept=".jpg,.jpeg,.png,.pdf,.tiff"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="artwork-input"
                    className="inline-flex min-w-0 cursor-pointer items-center gap-2 text-xs font-bold text-purple-400 hover:text-purple-300"
                  >
                    <Upload className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {uploadingFile
                        ? 'Uploading...'
                        : uploadedFileName
                        ? `Attached: ${uploadedFileName}`
                        : 'Choose photo or PDF file'}
                    </span>
                  </label>
                  <span className="text-[10px] text-slate-400">JPG, PNG, PDF</span>
                </div>
              )}

              <input
                type="text"
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Optional note (e.g. text to print, instructions, or send photo via WhatsApp)"
                aria-label="Optional order note"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>

            {/* Instant Order & Cart Actions */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleOrderNow}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-purple-600/30 transition-all hover:-translate-y-0.5 hover:from-purple-500 hover:to-indigo-500 active:translate-y-0"
              >
                <Zap className="h-4 w-4" />
                <span>Order Now • ₹{priceCalculation?.totalPrice ?? product.basePrice}</span>
              </button>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-3 text-xs font-bold text-white transition hover:border-purple-500/60 hover:bg-slate-800"
                >
                  {addedToCart ? <Check className="h-4 w-4 text-emerald-400" /> : <ShoppingBag className="h-4 w-4" />}
                  <span>{addedToCart ? 'Added to Cart' : 'Add to Cart'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppDesignOrder}
                  title="Chat directly on WhatsApp to design and order"
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-600/90 px-4 py-3 text-xs font-bold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4 fill-white" />
                  <span>Order on WhatsApp</span>
                </button>
              </div>

              {addedToCart && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                  <span className="font-semibold">Item added to your cart.</span>
                  <div className="flex items-center gap-3 font-bold">
                    <Link to="/cart" className="underline hover:text-white">View Cart</Link>
                    <Link to="/checkout" className="text-white underline hover:text-purple-300">Checkout &rarr;</Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Real Customer Displays (populated from admin Reference Images) */}
      {referenceImages.length > 0 && (
        <section className={`${SECTION} space-y-6`}>
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400">Real Customer Displays</span>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {isPhotoFrame ? 'How People Style Their ColorLex Frames' : `How People Style Their ${product.name}`}
            </h2>
            <p className="text-xs text-slate-300 sm:text-sm">
              {isPhotoFrame
                ? 'From modern gallery walls to desktop keepsakes, see real customer layouts across different sizes.'
                : 'Explore real customer displays and reference layouts across different sizes and finishes.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
            {referenceImages.map((img, idx) => {
              const sizesText =
                Array.isArray(img.recommendedSizes) && img.recommendedSizes.length > 0
                  ? `Sizes: ${img.recommendedSizes.join(', ')}`
                  : '';

              return (
                <div
                  key={img._id || `${img.imageUrl}-${idx}`}
                  className="group space-y-3 rounded-2xl border border-slate-800/90 bg-slate-900/70 p-3 shadow-lg shadow-slate-950/40 transition-colors hover:border-purple-500/40 sm:p-4"
                >
                  <button
                    type="button"
                    onClick={() => setGalleryPreviewIdx(idx)}
                    aria-label={`View ${img.title || `customer display ${idx + 1}`}`}
                    className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <img
                      src={getMediaUrl(img.imageUrl)}
                      alt={img.title || `${product.name} customer display ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    {img.tag && (
                      <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-purple-600/90 px-2 py-0.5 text-[10px] font-bold text-white shadow backdrop-blur-sm">
                        {img.tag}
                      </span>
                    )}
                    <span className="pointer-events-none absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-90 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <ZoomIn className="h-3.5 w-3.5" />
                    </span>
                  </button>
                  {(img.title || sizesText) && (
                    <div className="px-1">
                      {img.title && <h3 className="text-sm font-bold text-white">{img.title}</h3>}
                      {sizesText && <p className="mt-0.5 text-xs text-slate-400">{sizesText}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lightbox Modal for Real Customer Displays */}
      {galleryPreviewIdx !== null && referenceImages[galleryPreviewIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setGalleryPreviewIdx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-bold text-white sm:text-base">
                    {referenceImages[galleryPreviewIdx].title || `Customer Display #${galleryPreviewIdx + 1}`}
                  </h3>
                  {referenceImages[galleryPreviewIdx].tag && (
                    <span className="rounded-md border border-purple-500/30 bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                      {referenceImages[galleryPreviewIdx].tag}
                    </span>
                  )}
                </div>
                {referenceImages[galleryPreviewIdx].recommendedSizes?.length > 0 && (
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Sizes: {referenceImages[galleryPreviewIdx].recommendedSizes.join(', ')}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setGalleryPreviewIdx(null)}
                aria-label="Close preview"
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex items-center justify-center bg-gray-300 p-3 sm:p-5">
              <img
                src={getMediaUrl(referenceImages[galleryPreviewIdx].imageUrl)}
                alt={referenceImages[galleryPreviewIdx].title || `Customer display ${galleryPreviewIdx + 1}`}
                className="max-h-[68vh] w-auto rounded-xl object-contain"
              />

              {referenceImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous display image"
                    onClick={() =>
                      setGalleryPreviewIdx(
                        (galleryPreviewIdx - 1 + referenceImages.length) % referenceImages.length
                      )
                    }
                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-white shadow-lg transition hover:border-purple-500 hover:bg-purple-600"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next display image"
                    onClick={() =>
                      setGalleryPreviewIdx((galleryPreviewIdx + 1) % referenceImages.length)
                    }
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-white shadow-lg transition hover:border-purple-500 hover:bg-purple-600"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-xs text-slate-400 sm:px-6">
              <span>
                {galleryPreviewIdx + 1} of {referenceImages.length}
              </span>
              <button
                type="button"
                onClick={() => setGalleryPreviewIdx(null)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reviews */}
      <section className={`${SECTION} space-y-6`}>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-400">
              Customer Feedback
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Verified Customer Reviews</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-2xl border border-slate-800/90 bg-slate-900/70 px-4 py-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <span className="text-sm font-black text-white">{product.rating || 4.9} out of 5</span>
            <span className="text-xs text-slate-400">({reviews.length} verified)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:gap-6 md:grid-cols-2">
          {reviews.map((rev, idx) => (
            <div
              key={rev.id || idx}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-lg shadow-slate-950/40 sm:p-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{rev.author}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-950/80 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Verified Buyer</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">{rev.date}</span>
                </div>

                <div className="flex items-center gap-1">
                  {[...Array(rev.rating || 5)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                {rev.sizePurchased && (
                  <div className="text-[11px] font-medium text-purple-300">
                    Purchased: <span className="font-semibold text-white">{rev.sizePurchased}</span>
                    {rev.framePurchased && <span> • {rev.framePurchased}</span>}
                  </div>
                )}

                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">{rev.comment}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <ThumbsUp className="h-3 w-3" />
                  <span>Helpful review</span>
                </span>
                <span>ColorLex Print Studio</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* You may also like */}
      {suggestedProducts.length > 0 && (
        <section className={`${SECTION} space-y-6`}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-purple-400">
                More From ColorLex
              </span>
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">You May Also Like</h2>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Explore other premium print products curated for you.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => suggestionsRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300 transition-all hover:border-purple-500 hover:text-white"
                aria-label="Scroll left"
              >
                <ArrowRight className="h-4 w-4 rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => suggestionsRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300 transition-all hover:border-purple-500 hover:text-white"
                aria-label="Scroll right"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={suggestionsRef} className="scrollbar-hide flex gap-3.5 overflow-x-auto scroll-smooth pb-2 sm:gap-5">
            {suggestedProducts.map((sp) => {
              const catName = typeof sp.category === 'object' ? sp.category?.name : '';
              const heroImage = getMediaUrl(sp.images?.[0]) || '/images/banner-6.png';

              return (
                <Link
                  key={sp._id || sp.slug}
                  to={`/product/${sp.slug}`}
                  className="group relative flex w-[72%] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/70 shadow-lg shadow-slate-950/40 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/60 hover:shadow-xl sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)]"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gray-300">
                    <img
                      src={heroImage}
                      alt={sp.name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />

                    {catName && (
                      <span className="absolute left-2.5 top-2.5 max-w-[60%] truncate rounded-md bg-purple-600/90 px-2 py-0.5 text-[9px] font-black uppercase text-white shadow-sm backdrop-blur-md">
                        {catName}
                      </span>
                    )}
                    {sp.isBestSeller && (
                      <span className="absolute right-2.5 top-2.5 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[9px] font-black uppercase text-white shadow-sm">
                        Best Seller
                      </span>
                    )}

                    {/* Hover overlay (desktop only) */}
                    <div className="absolute inset-0 hidden items-center justify-center bg-purple-900/40 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 md:flex">
                      <span className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-lg">
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Product</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2 p-3 sm:p-4">
                    <div>
                      <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white transition-colors group-hover:text-purple-300">
                        {sp.name}
                      </h3>
                      {sp.description && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">{sp.description}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-2.5">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-slate-400">Starting at</span>
                        <span className="text-base font-black text-white">₹{sp.basePrice ?? '—'}</span>
                      </div>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-purple-500/40 bg-purple-600/20 text-purple-400 transition-all group-hover:bg-purple-600 group-hover:text-white">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}