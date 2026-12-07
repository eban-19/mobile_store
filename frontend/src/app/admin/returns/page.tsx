"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, RotateCcw, Search, X } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminReturnCounts,
  PaginationMeta,
  ReturnRequest,
  ReturnStatus,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatPrice } from "@/lib/utils";

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [counts, setCounts] = useState<AdminReturnCounts>({
    requested: 0,
    approved: 0,
    received: 0,
    refunded: 0,
    total: 0,
  });
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | ReturnStatus>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [inspectReturn, setInspectReturn] = useState<ReturnRequest | null>(
    null
  );
  const [condition, setCondition] = useState("Like New / Unopened");
  const [inspectionNote, setInspectionNote] = useState("");
  const [restockItems, setRestockItems] = useState(true);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadReturns = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listReturns({
        page,
        limit: 20,
        status: statusFilter,
        search: searchQuery || undefined,
      });
      setReturns(res.data.returns);
      setCounts(res.data.counts);
      setPagination(res.pagination);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to load return requests."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleTransition = async (
    returnId: string,
    status: "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED" | "CLOSED",
    extra?: {
      condition?: string | null;
      inspectionNote?: string | null;
      restockItems?: boolean;
    }
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(returnId);
    try {
      await adminApi.updateReturnStatus(returnId, {
        status,
        ...extra,
      });
      setInspectReturn(null);
      setFeedback(`Return request marked as ${status}.`);
      await loadReturns();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update return request."
      );
    } finally {
      setBusyId(null);
    }
  };

  const tabs: Array<{
    value: "" | ReturnStatus;
    label: string;
    count?: number;
  }> = [
    { value: "", label: "All", count: counts.total },
    { value: "REQUESTED", label: "Requested", count: counts.requested },
    { value: "APPROVED", label: "Approved", count: counts.approved },
    { value: "RECEIVED", label: "Received", count: counts.received },
    { value: "REFUNDED", label: "Refunded", count: counts.refunded },
    { value: "REJECTED", label: "Rejected" },
    { value: "CLOSED", label: "Closed" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Returns & Refunds
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review return requests, inspect returned devices, restock inventory,
            and issue refunds
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search RET #, order #, reason..."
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
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              )}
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
          Loading return requests...
        </div>
      ) : returns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <RotateCcw className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            No return requests found
          </p>
          <p className="text-xs text-slate-400">
            Customer return requests for delivered orders appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Return #</th>
                  <th className="py-3 px-4">Order & Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Refund</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((ret) => {
                  const totalRefund = ret.items.reduce(
                    (sum, i) => sum + Number(i.refundAmount ?? 0),
                    0
                  );

                  return (
                    <tr
                      key={ret.returnId}
                      className="hover:bg-slate-50/60 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-slate-950">
                          {ret.returnNumber}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {formatDate(ret.requestedAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-slate-900">
                          {ret.order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ret.order.customerName}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {ret.items.map((item) => (
                          <p key={item.returnItemId} className="text-slate-800">
                            {item.orderItem.productName}{" "}
                            <span className="font-mono text-slate-500">
                              ({item.orderItem.sku}) × {item.quantity}
                            </span>
                          </p>
                        ))}
                      </td>
                      <td className="py-3.5 px-4 text-xs max-w-xs">
                        <p className="font-medium text-slate-900">
                          {ret.reason}
                        </p>
                        {ret.description && (
                          <p className="text-slate-500 line-clamp-2 mt-0.5">
                            {ret.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                        {formatPrice(totalRefund)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant={
                            ret.status === "REFUNDED" ||
                            ret.status === "APPROVED"
                              ? "success"
                              : ret.status === "REJECTED"
                              ? "destructive"
                              : ret.status === "RECEIVED"
                              ? "primary"
                              : "warning"
                          }
                        >
                          {ret.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {ret.status === "REQUESTED" && (
                            <>
                              <Button
                                size="sm"
                                disabled={busyId === ret.returnId}
                                onClick={() =>
                                  void handleTransition(ret.returnId, "APPROVED")
                                }
                                className="gap-1"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyId === ret.returnId}
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() =>
                                  void handleTransition(ret.returnId, "REJECTED")
                                }
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {ret.status === "APPROVED" && (
                            <Button
                              size="sm"
                              disabled={busyId === ret.returnId}
                              onClick={() => {
                                setInspectReturn(ret);
                                setCondition("Good / Resellable");
                                setInspectionNote("");
                                setRestockItems(true);
                              }}
                            >
                              Mark Received
                            </Button>
                          )}
                          {(ret.status === "RECEIVED" ||
                            ret.status === "APPROVED") && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === ret.returnId}
                              onClick={() =>
                                void handleTransition(ret.returnId, "REFUNDED")
                              }
                            >
                              Issue Refund
                            </Button>
                          )}
                          {(ret.status === "REFUNDED" ||
                            ret.status === "REJECTED") && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === ret.returnId}
                              onClick={() =>
                                void handleTransition(ret.returnId, "CLOSED")
                              }
                            >
                              Close
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Receive & Inspect Return Modal */}
      {inspectReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => !busyId && setInspectReturn(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleTransition(inspectReturn.returnId, "RECEIVED", {
                condition: condition.trim() || null,
                inspectionNote: inspectionNote.trim() || null,
                restockItems,
              });
            }}
            className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  Receive Return — {inspectReturn.returnNumber}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inspect returned condition before restocking inventory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectReturn(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Item Condition
                </label>
                <Input
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder="Good / Unopened / Damaged"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Inspection Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={inspectionNote}
                  onChange={(e) => setInspectionNote(e.target.value)}
                  placeholder="Box intact, screen tested..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restockItems}
                  onChange={(e) => setRestockItems(e.target.checked)}
                />
                Add returned item quantity back into fulfillment branch stock
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setInspectReturn(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={Boolean(busyId)}>
                Confirm Received
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
