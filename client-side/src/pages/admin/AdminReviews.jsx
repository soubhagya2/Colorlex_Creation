import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Star,
  Trash2,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../../services/api';
import OptimizedImage from '../../components/OptimizedImage';
import { Skeleton, TableRowsSkeleton } from '../../components/skeletons/Skeleton';

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(d);
};

const formatVariant = (variant) => {
  if (!variant || typeof variant !== 'object') return '';
  return [variant.size, variant.material, variant.finish]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(' • ');
};

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    totalReviews: 0,
    averageRating: 0,
    ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 0,
    hasPrevPage: false,
    hasNextPage: false
  });
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    productId: '',
    customerName: '',
    rating: 5,
    comment: '',
    verifiedPurchase: true,
    size: '',
    material: '',
    finish: ''
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        sort
      });
      if (search) params.set('search', search);
      if (ratingFilter) params.set('rating', ratingFilter);

      const res = await apiFetch(`/reviews/admin?${params.toString()}`);
      if (res?.success && res.data) {
        setReviews(res.data.reviews || []);
        setStats(
          res.data.stats || {
            totalReviews: 0,
            averageRating: 0,
            ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
          }
        );
        setPagination(
          res.data.pagination || {
            page: 1,
            limit: 15,
            totalItems: 0,
            totalPages: 0,
            hasPrevPage: false,
            hasNextPage: false
          }
        );
      }
    } catch (err) {
      toast.error('Failed to load customer reviews', { description: err.message });
    } finally {
      setLoading(false);
    }
  }, [page, search, ratingFilter, sort]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const confirmDeleteReview = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    const toastId = toast.loading('Deleting review...');
    try {
      const res = await apiFetch(`/reviews/admin/${deleteTarget._id}`, { method: 'DELETE' });
      if (res?.success) {
        toast.success('Review deleted and rating updated', { id: toastId });
        setDeleteTarget(null);
        if (reviews.length <= 1 && page > 1) {
          setPage((p) => p - 1);
        } else {
          fetchReviews();
        }
      }
    } catch (err) {
      toast.error('Failed to delete review', { id: toastId, description: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const openAddModal = async () => {
    setShowAddModal(true);
    if (products.length === 0) {
      setProductsLoading(true);
      try {
        const res = await apiFetch('/products?sort=name');
        const list = res?.data || [];
        setProducts(list);
        if (list.length > 0 && !reviewForm.productId) {
          setReviewForm((prev) => ({ ...prev, productId: list[0]._id }));
        }
      } catch (err) {
        toast.error('Failed to load products', { description: err.message });
      } finally {
        setProductsLoading(false);
      }
    }
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.productId) {
      toast.error('Please select a product');
      return;
    }
    if (!reviewForm.customerName.trim()) {
      toast.error('Customer name is required');
      return;
    }

    setSubmittingReview(true);
    const toastId = toast.loading('Adding customer review...');
    try {
      const res = await apiFetch('/reviews/admin', {
        method: 'POST',
        body: JSON.stringify({
          productId: reviewForm.productId,
          customerName: reviewForm.customerName.trim(),
          rating: reviewForm.rating,
          comment: reviewForm.comment.trim(),
          verifiedPurchase: reviewForm.verifiedPurchase,
          purchasedVariant: {
            size: reviewForm.size.trim(),
            material: reviewForm.material.trim(),
            finish: reviewForm.finish.trim()
          }
        })
      });
      if (res?.success) {
        toast.success('Customer review added!', { id: toastId });
        setShowAddModal(false);
        setReviewForm((prev) => ({
          ...prev,
          customerName: '',
          rating: 5,
          comment: '',
          verifiedPurchase: true,
          size: '',
          material: '',
          finish: ''
        }));
        setPage(1);
        fetchReviews();
      }
    } catch (err) {
      toast.error('Failed to add review', { id: toastId, description: err.message });
    } finally {
      setSubmittingReview(false);
    }
  };

  const lowRatingsCount =
    (stats.ratingDistribution?.[1] || 0) + (stats.ratingDistribution?.[2] || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Customer Reviews</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Monitor verified buyer feedback, add customer reviews, and moderate existing reviews
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Review</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-400">Total Reviews</span>
          {loading ? (
            <Skeleton className="mt-1.5 h-8 w-16 rounded-lg" />
          ) : (
            <p className="content-reveal text-2xl font-extrabold text-white mt-1">{stats.totalReviews}</p>
          )}
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-400">Average Rating</span>
          {loading ? (
            <Skeleton className="mt-1.5 h-8 w-20 rounded-lg" />
          ) : (
            <div className="content-reveal flex items-center gap-2 mt-1">
              <p className="text-2xl font-extrabold text-white">
                {stats.totalReviews > 0 ? stats.averageRating.toFixed(1) : '0.0'}
              </p>
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            </div>
          )}
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-400">5-Star Reviews</span>
          {loading ? (
            <Skeleton className="mt-1.5 h-8 w-14 rounded-lg" />
          ) : (
            <p className="content-reveal text-2xl font-extrabold text-emerald-400 mt-1">
              {stats.ratingDistribution?.[5] || 0}
            </p>
          )}
        </div>
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-400">Low Ratings (1–2★)</span>
          {loading ? (
            <Skeleton className="mt-1.5 h-8 w-14 rounded-lg" />
          ) : (
            <p className="content-reveal text-2xl font-extrabold text-rose-400 mt-1">{lowRatingsCount}</p>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search customer, product, or review text..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by rating"
            value={ratingFilter}
            onChange={(e) => {
              setPage(1);
              setRatingFilter(e.target.value);
            }}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 [color-scheme:dark] focus:outline-none focus:border-purple-500"
          >
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>

          <select
            aria-label="Sort reviews"
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 [color-scheme:dark] focus:outline-none focus:border-purple-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>

          <span className="text-xs text-slate-400 font-semibold ml-1">
            {pagination.totalItems} Matching
          </span>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="p-4">Product</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Rating & Feedback</th>
                <th className="p-4">Order / Date</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {loading ? (
                <TableRowsSkeleton
                  rows={6}
                  columns={['product', 'stack', 'review', 'stack', 'actions']}
                />
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-10 text-center">
                    <MessageSquare className="w-7 h-7 text-slate-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-300">No reviews found</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Try clearing your search or rating filter.
                    </p>
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => {
                  const variantText = formatVariant(rev.purchasedVariant);
                  return (
                    <tr key={rev._id} className="content-reveal hover:bg-slate-900/50 transition-colors align-top">
                      <td className="p-4 min-w-[200px]">
                        <div className="flex items-center gap-3">
                          {rev.product?.baseImage ? (
                            <OptimizedImage
                              src={rev.product.baseImage}
                              alt={rev.product?.name || 'Product'}
                              width={40}
                              height={40}
                              maxWidth={120}
                              widths={[80, 120]}
                              sizes="40px"
                              className="w-10 h-10 rounded-lg object-cover bg-slate-900 border border-slate-800 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-white text-xs truncate max-w-[180px]">
                              {rev.product?.name || 'Deleted Product'}
                            </p>
                            {rev.product?.slug && (
                              <Link
                                to={`/product/${rev.product.slug}#customer-reviews`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-300 mt-0.5"
                              >
                                <span>View Product</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 min-w-[170px]">
                        <p className="font-semibold text-white text-xs">
                          {rev.customer?.name || rev.customerName || 'Verified Customer'}
                        </p>
                        {rev.customer?.email && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{rev.customer.email}</p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {rev.verifiedPurchase && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified
                            </span>
                          )}
                          {rev.addedByAdmin && (
                            <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-950/60 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                              Admin Added
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 min-w-[260px] max-w-md">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold text-white">{rev.rating}/5</span>
                          {rev.isEdited && (
                            <span className="text-[10px] text-slate-500">(Edited)</span>
                          )}
                        </div>
                        {variantText && (
                          <p className="text-[11px] text-purple-300 mt-1">{variantText}</p>
                        )}
                        {rev.comment ? (
                          <p className="text-xs text-slate-300 mt-1.5 whitespace-pre-line break-words leading-relaxed">
                            {rev.comment}
                          </p>
                        ) : (
                          <p className="text-[11px] italic text-slate-500 mt-1">
                            Rating only (no written comment)
                          </p>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap text-xs text-slate-400">
                        {rev.order?.orderNumber && (
                          <p className="font-mono text-slate-200 font-semibold">
                            {rev.order.orderNumber}
                          </p>
                        )}
                        <p className="mt-0.5">{formatDate(rev.createdAt)}</p>
                      </td>

                      <td className="p-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rev)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-800/70 text-xs font-semibold transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:border-purple-500 hover:text-white disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Add Customer Review Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-white">Add Customer Review</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Publish a customer review for any product and update its rating stats.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Product *</label>
                <select
                  required
                  disabled={productsLoading}
                  value={reviewForm.productId}
                  onChange={(e) => setReviewForm({ ...reviewForm, productId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white [color-scheme:dark] focus:outline-none focus:border-purple-500"
                >
                  {productsLoading ? (
                    <option value="">Loading products...</option>
                  ) : products.length === 0 ? (
                    <option value="">No products available</option>
                  ) : (
                    products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={reviewForm.customerName}
                  onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                  placeholder="e.g. Aarav Mehta"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Star Rating *
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                      className="p-1 rounded-lg hover:bg-slate-800 transition-colors"
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewForm.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-300">
                    {reviewForm.rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Review Feedback
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Write the customer's feedback about print quality, finish, delivery..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Size (Optional)
                  </label>
                  <input
                    type="text"
                    value={reviewForm.size}
                    onChange={(e) => setReviewForm({ ...reviewForm, size: e.target.value })}
                    placeholder="e.g. 12x18 in"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Material (Optional)
                  </label>
                  <input
                    type="text"
                    value={reviewForm.material}
                    onChange={(e) => setReviewForm({ ...reviewForm, material: e.target.value })}
                    placeholder="e.g. Acrylic"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Finish (Optional)
                  </label>
                  <input
                    type="text"
                    value={reviewForm.finish}
                    onChange={(e) => setReviewForm({ ...reviewForm, finish: e.target.value })}
                    placeholder="e.g. Matte"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={reviewForm.verifiedPurchase}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, verifiedPurchase: e.target.checked })
                  }
                  className="rounded border-slate-700 bg-slate-950 text-purple-600 focus:ring-purple-500"
                />
                <span>Mark as Verified Purchase</span>
              </label>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview || productsLoading}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg shadow-purple-600/30 disabled:opacity-50"
                >
                  {submittingReview ? 'Saving...' : 'Publish Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Review?</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Are you sure you want to delete this review by{' '}
                  <span className="font-semibold text-white">
                    {deleteTarget.customer?.name || deleteTarget.customerName || 'Verified Customer'}
                  </span>
                  ? Product rating stats will be recalculated.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteReview}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete Review'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
