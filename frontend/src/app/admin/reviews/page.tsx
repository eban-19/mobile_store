"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  MessageSquare,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminReviewCounts,
  AdminReviewItem,
  PaginationMeta,
  ReviewStatus,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [counts, setCounts] = useState<AdminReviewCounts>({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | ReviewStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listReviews({
        page,
        limit: 20,
        status: statusFilter,
        search: searchQuery || undefined,
      });
      setReviews(res.data.reviews);
      setCounts(res.data.counts);
      setPagination(res.pagination);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to load reviews."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleModerate = async (
    reviewId: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(reviewId);
    try {
      await adminApi.moderateReview(reviewId, status);
      setFeedback(`Review ${status.toLowerCase()}.`);
      await loadReviews();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to moderate review."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(reviewId);
    try {
      await adminApi.deleteReview(reviewId);
      setFeedback("Review deleted.");
      await loadReviews();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to delete review."
      );
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{ value: "" | ReviewStatus; label: string; count: number }> =
    [
      { value: "", label: "All", count: counts.total },
      { value: "PENDING", label: "Pending", count: counts.pending },
      { value: "APPROVED", label: "Approved", count: counts.approved },
      { value: "REJECTED", label: "Rejected", count: counts.rejected },
    ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Product Reviews
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Moderate verified-buyer product ratings and feedback before they
            publish
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search product, customer, text..."
            className="h-10 pl-9 bg-white"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-400">
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">No reviews found</p>
          <p className="text-xs text-slate-400">
            Verified reviews submitted by customers appear here for approval.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Rating & Review</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviews.map((review) => (
                  <tr
                    key={review.reviewId}
                    className="hover:bg-slate-50/60 transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Link
                        href={`/admin/products/${review.product.productId}`}
                        className="font-semibold text-slate-950 hover:text-blue-600"
                      >
                        {review.product.name}
                      </Link>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">
                        {review.orderItem.sku}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900">
                        {review.user.firstName} {review.user.lastName}
                      </p>
                      <p className="text-xs font-mono text-slate-500">
                        {review.orderItem.order.orderNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= review.rating
                                ? "fill-amber-400 text-amber-400"
                                : "fill-slate-100 text-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                      {review.title && (
                        <p className="font-semibold text-slate-900 text-xs sm:text-sm">
                          {review.title}
                        </p>
                      )}
                      {review.comment && (
                        <p className="text-xs text-slate-600 line-clamp-3 mt-0.5">
                          {review.comment}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(review.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        variant={
                          review.status === "APPROVED"
                            ? "success"
                            : review.status === "REJECTED"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {review.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {review.status !== "APPROVED" && (
                          <Button
                            size="sm"
                            disabled={busyId === review.reviewId}
                            onClick={() =>
                              void handleModerate(review.reviewId, "APPROVED")
                            }
                            className="gap-1"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                        )}
                        {review.status !== "REJECTED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === review.reviewId}
                            onClick={() =>
                              void handleModerate(review.reviewId, "REJECTED")
                            }
                            className="gap-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === review.reviewId}
                          onClick={() => void handleDelete(review.reviewId)}
                          title="Delete review"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
