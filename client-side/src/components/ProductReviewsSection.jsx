import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Star,
  CheckCircle2,
  MessageSquare,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Skeleton } from './skeletons/Skeleton';

const REVIEWS_PER_PAGE = 4;
const MAX_COMMENT_LENGTH = 1500;

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

const EMPTY_SUMMARY = {
  averageRating: 0,
  totalReviews: 0,
  ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
};

const EMPTY_PAGINATION = {
  page: 1,
  limit: REVIEWS_PER_PAGE,
  totalItems: 0,
  totalPages: 0,
  hasPrevPage: false,
  hasNextPage: false
};

const EMPTY_ELIGIBILITY = {
  isAuthenticated: false,
  hasPurchased: false,
  hasPendingOrder: false,
  hasReviewed: false,
  canReview: false,
  existingReview: null
};

const formatDate = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
};

const formatVariant = (variant) => {
  if (!variant || typeof variant !== 'object') return '';
  return [variant.size, variant.material, variant.finish]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(' • ');
};

const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('...');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
};

function StarDisplay({ rating = 0, size = 'h-4 w-4' }) {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${safe.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const pct = Math.max(0, Math.min(100, (safe - (star - 1)) * 100));
        return (
          <span key={star} className="relative inline-flex shrink-0">
            <Star className={`${size} text-slate-700`} />
            {pct > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
                <Star className={`${size} fill-amber-400 text-amber-400`} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

function StarPicker({ value, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="radiogroup"
        aria-label="Star rating"
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            disabled={disabled}
            onMouseEnter={() => !disabled && setHovered(star)}
            onClick={() => !disabled && onChange(star)}
            className="rounded-md p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
          >
            <Star
              className={`h-5 w-5 transition-colors ${
                star <= active ? 'fill-amber-400 text-amber-400' : 'text-slate-600 hover:text-amber-300'
              }`}
            />
          </button>
        ))}
      </div>
      {active > 0 && (
        <span className="text-xs font-semibold text-amber-300">{RATING_LABELS[active]}</span>
      )}
    </div>
  );
}

export default function ProductReviewsSection({
  product,
  onSummaryChange,
  sectionClass = 'mx-3 sm:mx-6 lg:mx-8'
}) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const sectionRef = useRef(null);
  const onSummaryChangeRef = useRef(onSummaryChange);
  const activeRequestRef = useRef(0);
  const userId = user?._id || '';

  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  const productIdentifier = /^[0-9a-fA-F]{24}$/.test(String(product?._id || ''))
    ? product._id
    : product?.slug || '';

  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [eligibility, setEligibility] = useState(EMPTY_ELIGIBILITY);

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Create form state
  const [showWriteForm, setShowWriteForm] = useState(false);
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit / Delete state
  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setPage(1);
    setSort('newest');
    setShowWriteForm(false);
    setNewRating(0);
    setNewComment('');
    setFormError('');
    setEditingId(null);
    setEditError('');
    setConfirmDeleteId(null);
  }, [productIdentifier]);

  const fetchReviews = useCallback(
    async ({ targetPage = page, targetSort = sort } = {}) => {
      if (!productIdentifier || authLoading) return;
      const reqId = ++activeRequestRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(REVIEWS_PER_PAGE),
          sort: targetSort
        });

        const res = await apiFetch(
          `/reviews/product/${encodeURIComponent(productIdentifier)}?${params.toString()}`
        );
        if (reqId !== activeRequestRef.current) return;
        if (res?.success && res.data) {
          const nextSummary = res.data.summary || EMPTY_SUMMARY;
          setSummary(nextSummary);
          setReviews(Array.isArray(res.data.reviews) ? res.data.reviews : []);
          setPagination(res.data.pagination || EMPTY_PAGINATION);
          setEligibility(res.data.eligibility || EMPTY_ELIGIBILITY);
          onSummaryChangeRef.current?.(nextSummary);
        }
      } catch (err) {
        if (reqId !== activeRequestRef.current) return;
        if (err?.status === 404) {
          setSummary(EMPTY_SUMMARY);
          setReviews([]);
          setPagination(EMPTY_PAGINATION);
          setEligibility({ ...EMPTY_ELIGIBILITY, isAuthenticated: Boolean(userId) });
          onSummaryChangeRef.current?.(EMPTY_SUMMARY);
        } else {
          setFetchError(err?.message || 'Unable to load reviews right now.');
        }
      } finally {
        if (reqId === activeRequestRef.current) setLoading(false);
      }
    },
    [productIdentifier, authLoading, page, sort, userId]
  );

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    if (location.hash === '#customer-reviews' && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash, productIdentifier]);

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || (pagination.totalPages > 0 && nextPage > pagination.totalPages)) return;
    setPage(nextPage);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    setFormError('');
    if (newRating < 1 || newRating > 5) {
      setFormError('Please select a star rating from 1 to 5.');
      return;
    }
    if (newComment.trim().length > MAX_COMMENT_LENGTH) {
      setFormError(`Feedback must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`/reviews/product/${encodeURIComponent(productIdentifier)}`, {
        method: 'POST',
        body: JSON.stringify({ rating: newRating, comment: newComment.trim() })
      });
      if (res?.success) {
        toast.success('Review submitted');
        setShowWriteForm(false);
        setNewRating(0);
        setNewComment('');
        setPage(1);
        await fetchReviews({ targetPage: 1, targetSort: sort });
      }
    } catch (err) {
      const msg = err?.message || 'Could not submit your review.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review) => {
    if (!review) return;
    setShowWriteForm(false);
    setConfirmDeleteId(null);
    setEditingId(review._id);
    setEditRating(review.rating);
    setEditComment(review.comment || '');
    setEditError('');
  };

  const handleSaveEdit = async (e, reviewId) => {
    e.preventDefault();
    setEditError('');
    if (editRating < 1 || editRating > 5) {
      setEditError('Please choose a rating between 1 and 5 stars.');
      return;
    }
    if (editComment.trim().length > MAX_COMMENT_LENGTH) {
      setEditError(`Feedback must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      return;
    }

    setSavingEdit(true);
    try {
      const res = await apiFetch(`/reviews/${reviewId}`, {
        method: 'PUT',
        body: JSON.stringify({ rating: editRating, comment: editComment.trim() })
      });
      if (res?.success) {
        toast.success('Review updated');
        setEditingId(null);
        await fetchReviews();
      }
    } catch (err) {
      const msg = err?.message || 'Failed to update review.';
      setEditError(msg);
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setDeleting(true);
    try {
      const res = await apiFetch(`/reviews/${reviewId}`, { method: 'DELETE' });
      if (res?.success) {
        toast.success('Review deleted');
        setConfirmDeleteId(null);
        setEditingId(null);
        const nextPage = reviews.length <= 1 && page > 1 ? page - 1 : page;
        if (nextPage !== page) setPage(nextPage);
        await fetchReviews({ targetPage: nextPage, targetSort: sort });
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to delete review.');
    } finally {
      setDeleting(false);
    }
  };

  const ownReview = eligibility.existingReview;
  // Show user's own review even if they're viewing another page/filter and clicked edit
  const editingOwnOutOfPage =
    editingId && ownReview && editingId === ownReview._id && !reviews.some((r) => r._id === editingId);
  const pageNumbers = getPageNumbers(pagination.page, pagination.totalPages);

  return (
    <section
      id="customer-reviews"
      ref={sectionRef}
      className={`${sectionClass} scroll-mt-24 space-y-5`}
    >
      {/* Clean Header */}
      <div className="space-y-1 text-center">
        <span className="block text-xs font-bold uppercase tracking-wider text-amber-400">
          Customer Feedback
        </span>
        <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
          Verified Customer Reviews
        </h2>
      </div>

      {/* Unified Reviews Card */}
      <div className="space-y-5 rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-xl sm:rounded-3xl sm:p-6">
        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          {/* Average Rating */}
          {loading ? (
            <div className="flex flex-col items-center gap-2 sm:items-start">
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-10 w-16 rounded-lg sm:h-12 sm:w-20" />
                <Skeleton className="h-4 w-16 rounded" />
              </div>
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-4 w-24 rounded sm:h-5 sm:w-28" />
                <Skeleton className="h-3.5 w-28 rounded" />
              </div>
            </div>
          ) : (
            <div className="content-reveal flex flex-col items-center sm:items-start">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-white sm:text-5xl">
                  {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : '0.0'}
                </span>
                <span className="text-sm font-semibold text-slate-400">out of 5</span>
              </div>

              <div className="mt-2 flex items-center gap-2.5">
                <StarDisplay rating={summary.averageRating} size="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-xs font-semibold text-slate-300">
                  {summary.totalReviews === 0
                    ? 'No reviews yet'
                    : `${summary.totalReviews} verified review${summary.totalReviews === 1 ? '' : 's'}`}
                </span>
              </div>
            </div>
          )}

          {/* Simple Eligibility Action (shown after data resolves without error) */}
          {loading || authLoading ? (
            <Skeleton className="h-8 w-32 shrink-0 rounded-xl" />
          ) : !fetchError ? (
            <div className="shrink-0">
              {!user ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate('/login', { state: { from: `${location.pathname}#customer-reviews` } })
                  }
                  className="rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2 text-xs font-bold text-white transition hover:border-purple-500 hover:bg-purple-600"
                >
                  Sign in to review
                </button>
              ) : eligibility.canReview ? (
                <button
                  type="button"
                  onClick={() => setShowWriteForm((prev) => !prev)}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-purple-600/20 transition hover:from-purple-500 hover:to-indigo-500"
                >
                  {showWriteForm ? 'Cancel' : 'Write a Review'}
                </button>
              ) : eligibility.hasReviewed && ownReview ? (
                <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs sm:justify-end">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Reviewed ({ownReview.rating}★)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(ownReview)}
                    className="font-bold text-purple-400 underline hover:text-purple-300"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === ownReview._id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => handleDeleteReview(ownReview._id)}
                        className="font-bold text-rose-400 underline hover:text-rose-300 disabled:opacity-50"
                      >
                        {deleting ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setConfirmDeleteId(ownReview._id);
                      }}
                      className="font-bold text-rose-400 underline hover:text-rose-300"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ) : eligibility.hasPendingOrder ? (
                <span className="inline-flex items-center rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-center text-[11px] font-semibold text-amber-300 sm:text-right">
                  Review unlocks once your order is paid or delivered.
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-[11px] font-medium text-slate-400">
                  Verified buyers only
                </span>
              )}
            </div>
          ) : null}
        </div>

        {/* Collapsible Write Review Form */}
        {showWriteForm && eligibility.canReview && (
          <form
            onSubmit={handleCreateReview}
            className="mt-5 space-y-3.5 border-t border-slate-800/80 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">Rate this product</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Purchase
              </span>
            </div>

            <StarPicker
              value={newRating}
              onChange={(val) => {
                setNewRating(val);
                if (formError) setFormError('');
              }}
              disabled={submitting}
            />

            <div className="space-y-1">
              <textarea
                rows={3}
                maxLength={MAX_COMMENT_LENGTH}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a review (optional)..."
                aria-label="Written feedback"
                disabled={submitting}
                className="w-full resize-y rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 sm:text-sm"
              />
              {newComment.length > 1200 && (
                <div className="text-right text-[10px] text-slate-500">
                  {newComment.length}/{MAX_COMMENT_LENGTH}
                </div>
              )}
            </div>

            {formError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 sm:px-5"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{submitting ? 'Submitting...' : 'Submit Review'}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setShowWriteForm(false);
                  setFormError('');
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Inline Edit Form if user clicked Edit while their review is on another page/filter */}
        {editingOwnOutOfPage && (
          <form
            onSubmit={(e) => handleSaveEdit(e, ownReview._id)}
            className="mt-5 space-y-3 border-t border-slate-800/80 pt-5"
          >
            <span className="block text-sm font-bold text-white">Edit your review</span>
            <StarPicker value={editRating} onChange={setEditRating} disabled={savingEdit} />
            <textarea
              rows={3}
              maxLength={MAX_COMMENT_LENGTH}
              value={editComment}
              onChange={(e) => setEditComment(e.target.value)}
              placeholder="Update your feedback (optional)..."
              className="w-full resize-y rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none sm:text-sm"
            />
            {editError && (
              <p className="text-xs text-rose-400">{editError}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-50"
              >
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingId(null)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Reviews Body (Sort, List, Empty/Loading/Error, Pagination) */}
        <div className="space-y-4 border-t border-slate-800/80 pt-5">
          {/* Minimal Sort Row */}
          {summary.totalReviews > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                {pagination.totalItems} review{pagination.totalItems === 1 ? '' : 's'}
              </span>

              <select
                aria-label="Sort reviews"
                value={sort}
                onChange={(e) => {
                  setPage(1);
                  setSort(e.target.value);
                }}
                className="shrink-0 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs font-semibold text-slate-200 [color-scheme:dark] focus:border-purple-500 focus:outline-none sm:px-3"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>
          )}

          {/* Fetch Error */}
          {fetchError && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <span>{fetchError}</span>
              <button
                type="button"
                onClick={() => fetchReviews()}
                className="font-bold text-white underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading / Empty / Review Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
              {Array.from({ length: REVIEWS_PER_PAGE }).map((_, i) => (
                <div
                  key={i}
                  aria-hidden="true"
                  className="space-y-3 rounded-xl border border-slate-800/70 bg-slate-950/40 p-3.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3 w-full rounded" />
                  <Skeleton className="h-3 w-4/5 rounded" />
                </div>
              ))}
            </div>
          ) : !fetchError && summary.totalReviews === 0 ? (
            <div className="content-reveal py-6 text-center sm:py-8">
              <MessageSquare className="mx-auto h-7 w-7 text-slate-500" />
              <p className="mt-2.5 text-sm font-bold text-white">No customer reviews yet</p>
              <p className="mt-1 text-xs text-slate-400">
                {eligibility.canReview
                  ? 'Be the first verified buyer to review this product.'
                  : 'Reviews from verified buyers will appear here.'}
              </p>
            </div>
          ) : !fetchError ? (
            <div className="content-reveal grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
              {reviews.map((rev) => {
                const authorName = rev.customer?.name || 'Verified Customer';
                const variantText = formatVariant(rev.purchasedVariant);
                const isEditing = editingId === rev._id;
                const isConfirmDelete = confirmDeleteId === rev._id;

                return (
                  <article
                    key={rev._id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-800/70 bg-slate-950/40 p-3.5 sm:gap-3 sm:p-4"
                  >
                <div className="space-y-2">
                  {/* Author, Badge & Date */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="break-words text-sm font-bold text-white">{authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-950/80 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Verified Purchase</span>
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 whitespace-nowrap pt-0.5 text-[11px] text-slate-400">
                      {formatDate(rev.createdAt)}
                      {rev.isEdited ? ' • Edited' : ''}
                    </span>
                  </div>

                  {isEditing ? (
                    <form onSubmit={(e) => handleSaveEdit(e, rev._id)} className="space-y-3 pt-1">
                      <StarPicker
                        value={editRating}
                        onChange={setEditRating}
                        disabled={savingEdit}
                      />
                      <textarea
                        rows={3}
                        maxLength={MAX_COMMENT_LENGTH}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        placeholder="Update your feedback (optional)..."
                        aria-label="Edit review comment"
                        className="w-full resize-y rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none sm:text-sm"
                      />
                      {editError && <p className="text-xs text-rose-400">{editError}</p>}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-50"
                        >
                          {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => setEditingId(null)}
                          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <StarDisplay rating={rev.rating} size="h-3.5 w-3.5" />

                      {variantText && (
                        <p className="text-[11px] font-medium text-purple-300">{variantText}</p>
                      )}

                      {rev.comment && (
                        <p className="whitespace-pre-line break-words text-xs leading-relaxed text-slate-300 sm:text-sm">
                          {rev.comment}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Owner Controls (only shown for user's own review) */}
                {rev.isOwner && !isEditing && (
                  <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 pt-2.5 text-[11px]">
                    {isConfirmDelete ? (
                      <>
                        <span className="text-rose-300">Delete review?</span>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => handleDeleteReview(rev._id)}
                          className="font-bold text-rose-400 hover:text-rose-300 disabled:opacity-50"
                        >
                          {deleting ? 'Deleting...' : 'Yes, Delete'}
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="font-semibold text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(rev)}
                          className="inline-flex items-center gap-1 font-semibold text-slate-300 transition hover:text-white"
                        >
                          <Edit3 className="h-3 w-3 text-purple-400" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setConfirmDeleteId(rev._id);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-rose-400 transition hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : null}

      {/* Simple Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <nav
          aria-label="Reviews pagination"
          className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
        >
          <button
            type="button"
            disabled={!pagination.hasPrevPage}
            onClick={() => handlePageChange(pagination.page - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:border-purple-500 hover:text-white disabled:opacity-40 sm:px-3"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden min-[400px]:inline">Prev</span>
          </button>

          {pageNumbers.map((item, idx) =>
            item === '...' ? (
              <span key={`ellipsis-${idx}`} className="px-1 text-xs text-slate-500 sm:px-1.5">
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => handlePageChange(item)}
                aria-current={pagination.page === item ? 'page' : undefined}
                className={`h-8 min-w-[2rem] rounded-xl border px-2 text-xs font-bold transition sm:px-2.5 ${
                  pagination.page === item
                    ? 'border-purple-500 bg-purple-600 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={!pagination.hasNextPage}
            onClick={() => handlePageChange(pagination.page + 1)}
            aria-label="Next page"
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:border-purple-500 hover:text-white disabled:opacity-40 sm:px-3"
          >
            <span className="hidden min-[400px]:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
        </div>
      </div>
    </section>
  );
}
