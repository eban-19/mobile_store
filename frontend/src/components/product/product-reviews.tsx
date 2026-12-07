"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquare, Star } from "lucide-react";
import { ApiError, reviewsApi } from "@/lib/api";
import type {
  PaginationMeta,
  ProductReview,
  ProductReviewSummary,
  ReviewEligibility,
} from "@/lib/types";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

function StarRow({
  rating,
  size = "sm",
  interactive = false,
  onSelect,
}: {
  rating: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onSelect?: (value: number) => void;
}) {
  const iconCls = size === "md" ? "h-5 w-5" : "h-4 w-4";

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        if (!interactive) {
          return (
            <Star
              key={star}
              className={`${iconCls} ${
                filled
                  ? "fill-amber-400 text-amber-400"
                  : "fill-slate-100 text-slate-300"
              }`}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onSelect?.(star)}
            className="p-0.5 cursor-pointer transition-transform hover:scale-110"
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            <Star
              className={`${iconCls} ${
                star <= rating
                  ? "fill-amber-400 text-amber-400"
                  : "fill-slate-100 text-slate-300"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth();

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState<ProductReviewSummary>({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [eligibility, setEligibility] = useState<ReviewEligibility | null>(null);
  const [selectedOrderItemId, setSelectedOrderItemId] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await reviewsApi.listForProduct(productId, {
        page,
        limit: 8,
      });
      setReviews(res.data.reviews);
      setSummary(res.data.summary);
      setPagination(res.pagination);
    } catch {
      // Non-blocking.
    } finally {
      setIsLoading(false);
    }
  }, [productId, page]);

  const loadEligibility = useCallback(async () => {
    if (!user) {
      setEligibility(null);
      return;
    }
    try {
      const res = await reviewsApi.getEligibility(productId);
      setEligibility(res.data);
      if (res.data.eligibleItems[0]) {
        setSelectedOrderItemId(res.data.eligibleItems[0].orderItemId);
      } else {
        setSelectedOrderItemId("");
      }
    } catch {
      setEligibility(null);
    }
  }, [user, productId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    void loadEligibility();
  }, [loadEligibility]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderItemId) return;

    setFeedback(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await reviewsApi.create(productId, {
        orderItemId: selectedOrderItemId,
        rating,
        title: title.trim() || null,
        comment: comment.trim() || null,
      });
      setTitle("");
      setComment("");
      setRating(5);
      setFeedback(
        "Thank you! Your review has been submitted and is awaiting moderation."
      );
      await loadEligibility();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to submit review."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-950 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            Customer Reviews
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Verified reviews from customers who purchased and received this
            product
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-950">
              {summary.totalReviews > 0
                ? summary.averageRating.toFixed(1)
                : "—"}
            </p>
            <p className="text-xs text-slate-500">
              {summary.totalReviews} review
              {summary.totalReviews === 1 ? "" : "s"}
            </p>
          </div>
          <StarRow rating={summary.averageRating} size="md" />
        </div>
      </div>

      {/* Rating Breakdown + Write Review Form */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          {/* Distribution Bars */}
          <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution[star] ?? 0;
              const pct =
                summary.totalReviews > 0
                  ? Math.round((count / summary.totalReviews) * 100)
                  : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 font-mono font-medium text-slate-700">
                    {star} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono text-slate-500">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Customer Review Form / Status */}
          {!user ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 text-xs sm:text-sm space-y-2">
              <p className="font-semibold text-slate-900">
                Bought this product?
              </p>
              <p className="text-slate-500">
                Sign in with your account to share your experience after
                delivery.
              </p>
              <Link href={`/login?redirect=/products/${productId}`}>
                <Button size="sm" variant="outline" className="mt-1">
                  Sign in to Review
                </Button>
              </Link>
            </div>
          ) : eligibility?.canReview ? (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
            >
              <p className="text-sm font-bold text-slate-950">
                Write a Verified Review
              </p>

              {eligibility.eligibleItems.length > 1 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Purchased Order Item
                  </label>
                  <select
                    value={selectedOrderItemId}
                    onChange={(e) => setSelectedOrderItemId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
                  >
                    {eligibility.eligibleItems.map((item) => (
                      <option key={item.orderItemId} value={item.orderItemId}>
                        {item.order.orderNumber} — {item.sku}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Rating
                </label>
                <StarRow
                  rating={rating}
                  size="md"
                  interactive
                  onSelect={setRating}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Headline (Optional)
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  placeholder="Summarize your experience"
                  className="bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Review Details
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={2000}
                  placeholder="How is the build quality, battery, or camera?"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {feedback && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {feedback}
                </p>
              )}
              {errorMsg && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {errorMsg}
                </p>
              )}

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Submitting..." : "Submit Review"}
              </Button>
            </form>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 text-xs space-y-2">
              {feedback ? (
                <p className="text-emerald-700 font-medium">{feedback}</p>
              ) : eligibility?.myReviews.length ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">
                    Your Submitted Review
                  </p>
                  {eligibility.myReviews.map((r) => (
                    <div
                      key={r.reviewId}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StarRow rating={r.rating} />
                        <Badge
                          variant={
                            r.status === "APPROVED"
                              ? "success"
                              : r.status === "REJECTED"
                              ? "destructive"
                              : "warning"
                          }
                        >
                          {r.status}
                        </Badge>
                      </div>
                      {r.title && (
                        <p className="font-semibold text-slate-900">
                          {r.title}
                        </p>
                      )}
                      {r.comment && (
                        <p className="text-slate-600">{r.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">
                  Only verified buyers whose orders are{" "}
                  <strong>Delivered</strong> or <strong>Completed</strong> can
                  post a review.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Public Approved Reviews List */}
        <div className="lg:col-span-7 space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl bg-slate-100"
                />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
              No approved customer reviews yet.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                {reviews.map((review) => (
                  <article key={review.reviewId} className="p-4 sm:p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StarRow rating={review.rating} />
                        <span className="text-xs font-semibold text-slate-900">
                          {review.user.firstName} {review.user.lastName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Buyer
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>

                    {review.title && (
                      <h3 className="text-sm font-bold text-slate-950">
                        {review.title}
                      </h3>
                    )}

                    {review.comment && (
                      <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                        {review.comment}
                      </p>
                    )}

                    {review.orderItem?.sku && (
                      <p className="text-[11px] font-mono text-slate-400">
                        Variant: {review.orderItem.sku}
                      </p>
                    )}
                  </article>
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-slate-500">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
