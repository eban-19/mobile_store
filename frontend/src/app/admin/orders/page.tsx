"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type { Order } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatPrice } from "@/lib/utils";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "READY_FOR_PICKUP", label: "Ready" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const NEXT_STATUS_OPTIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "READY_FOR_PICKUP", "SHIPPED", "CANCELLED"],
  PROCESSING: ["READY_FOR_PICKUP", "SHIPPED", "CANCELLED"],
  READY_FOR_PICKUP: ["COMPLETED", "DELIVERED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "COMPLETED"],
  DELIVERED: ["COMPLETED"],
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [deliveryProvider, setDeliveryProvider] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await adminApi.listOrders({
        page: 1,
        limit: 50,
        orderStatus: statusFilter || undefined,
      });
      setOrders(res.data);
    } catch {
      // Handled gracefully.
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const handleOpenDetail = async (orderId: string) => {
    setIsLoadingDetail(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.getOrder(orderId);
      setSelectedOrder(res.data);
      setDeliveryProvider(res.data.fulfillment?.deliveryProvider ?? "");
      setTrackingNumber(res.data.fulfillment?.trackingNumber ?? "");
      setStatusNote("");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to load order details."
      );
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleTransition = async (
    orderId: string,
    nextStatus: string,
    withTracking = false
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateOrderStatus(orderId, {
        orderStatus: nextStatus,
        ...(withTracking && deliveryProvider.trim()
          ? { deliveryProvider: deliveryProvider.trim() }
          : {}),
        ...(withTracking && trackingNumber.trim()
          ? { trackingNumber: trackingNumber.trim() }
          : {}),
        ...(withTracking && statusNote.trim()
          ? { note: statusNote.trim() }
          : {}),
      });
      setFeedback(`Order updated to ${nextStatus.replace(/_/g, " ")}.`);
      await loadOrders();
      if (selectedOrder?.orderId === orderId) {
        const refreshed = await adminApi.getOrder(orderId);
        setSelectedOrder(refreshed.data);
        setStatusNote("");
      }
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to update order."
      );
    }
  };

  const handleMarkPaid = async (orderId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.markCashPaymentPaid(orderId, "Cash collected by admin");
      setFeedback("Cash payment marked as PAID.");
      await loadOrders();
      if (selectedOrder?.orderId === orderId) {
        const refreshed = await adminApi.getOrder(orderId);
        setSelectedOrder(refreshed.data);
      }
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to mark payment as paid."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Orders
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track fulfillment progress and confirm cash collections
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, name, phone..."
            className="h-10 pl-9 bg-white"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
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
          Loading orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <ShoppingBag className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">No orders found</p>
          <p className="text-xs text-slate-400">
            Try switching the status filter or search query.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Placed</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const nextOptions =
                    NEXT_STATUS_OPTIONS[order.orderStatus] ?? [];
                  const forwardOptions = nextOptions.filter(
                    (s) => s !== "CANCELLED"
                  );
                  const canCancel = nextOptions.includes("CANCELLED");
                  const latestPayment = order.payments?.[0];
                  const canMarkCashPaid =
                    order.orderStatus !== "CANCELLED" &&
                    order.paymentStatus === "PENDING" &&
                    (latestPayment?.paymentMethod === "CASH_ON_DELIVERY" ||
                      latestPayment?.paymentMethod === "CASH_AT_PICKUP");

                  return (
                    <tr
                      key={order.orderId}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-950 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleOpenDetail(order.orderId)}
                          className="hover:text-blue-600 hover:underline cursor-pointer"
                        >
                          {order.orderNumber}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          {order.customerPhone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(order.placedAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant={
                            order.paymentStatus === "PAID"
                              ? "success"
                              : "warning"
                          }
                        >
                          {order.paymentStatus}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant={
                            order.orderStatus === "CANCELLED"
                              ? "destructive"
                              : order.orderStatus === "COMPLETED" ||
                                order.orderStatus === "DELIVERED"
                              ? "success"
                              : "primary"
                          }
                        >
                          {order.orderStatus.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-950 whitespace-nowrap">
                        {formatPrice(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1"
                            onClick={() => void handleOpenDetail(order.orderId)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>

                          {canMarkCashPaid && (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="gap-1"
                              onClick={() => void handleMarkPaid(order.orderId)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                              Paid
                            </Button>
                          )}

                          {forwardOptions.map((next, idx) => (
                            <Button
                              key={next}
                              size="sm"
                              variant={idx === 0 ? "default" : "outline"}
                              onClick={() =>
                                void handleTransition(order.orderId, next)
                              }
                            >
                              {next.replace(/_/g, " ")}
                            </Button>
                          ))}

                          {canCancel && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              onClick={() =>
                                void handleTransition(
                                  order.orderId,
                                  "CANCELLED"
                                )
                              }
                            >
                              Cancel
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
        </div>
      )}

      {/* Order Details Slide-over Drawer */}
      {(selectedOrder || isLoadingDetail) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setSelectedOrder(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-950 font-mono">
                  {isLoadingDetail
                    ? "Loading Order..."
                    : selectedOrder?.orderNumber}
                </h2>
                {selectedOrder && (
                  <p className="text-xs text-slate-500">
                    Placed {formatDate(selectedOrder.placedAt)} •{" "}
                    {selectedOrder.customerName} ({selectedOrder.customerPhone})
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close order details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedOrder && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Summary Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        selectedOrder.orderStatus === "CANCELLED"
                          ? "destructive"
                          : selectedOrder.orderStatus === "COMPLETED" ||
                            selectedOrder.orderStatus === "DELIVERED"
                          ? "success"
                          : "primary"
                      }
                    >
                      {selectedOrder.orderStatus.replace(/_/g, " ")}
                    </Badge>
                    <Badge
                      variant={
                        selectedOrder.paymentStatus === "PAID"
                          ? "success"
                          : "warning"
                      }
                    >
                      Payment: {selectedOrder.paymentStatus}
                    </Badge>
                    {selectedOrder.payments?.[0] && (
                      <Badge>
                        {selectedOrder.payments[0].paymentMethod.replace(
                          /_/g,
                          " "
                        )}
                      </Badge>
                    )}
                  </div>
                  <p className="font-mono text-lg font-bold text-slate-950">
                    {formatPrice(selectedOrder.totalAmount)}
                  </p>
                </div>

                {/* Items Table */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5" />
                    Order Items ({selectedOrder.items?.length ?? 0})
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-2.5 px-3">Product</th>
                          <th className="py-2.5 px-3">Qty</th>
                          <th className="py-2.5 px-3 text-right">Unit</th>
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedOrder.items ?? []).map((item) => (
                          <tr key={item.orderItemId}>
                            <td className="py-2.5 px-3">
                              <p className="font-semibold text-slate-950">
                                {item.productName}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">
                                {item.sku}
                                {item.variantDescription
                                  ? ` • ${item.variantDescription}`
                                  : ""}
                              </p>
                              {item.devices && item.devices.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {item.devices.map((d) => (
                                    <Badge
                                      key={d.device.deviceId}
                                      variant="primary"
                                      className="font-mono text-[10px]"
                                    >
                                      IMEI: {d.device.imei1}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono">
                              {item.quantity}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                              {formatPrice(item.unitPrice)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-950">
                              {formatPrice(item.lineTotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Fulfillment & Address */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 p-4 space-y-1.5 text-xs">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-blue-600" />
                      Fulfillment
                    </p>
                    <p className="text-slate-600">
                      Type:{" "}
                      <span className="font-semibold text-slate-900">
                        {selectedOrder.fulfillment?.fulfillmentType ?? "N/A"}
                      </span>
                    </p>
                    {selectedOrder.fulfillment?.pickupLocationName && (
                      <p className="text-slate-600">
                        Branch: {selectedOrder.fulfillment.pickupLocationName}
                      </p>
                    )}
                    {selectedOrder.fulfillment?.deliveryProvider && (
                      <p className="text-slate-600">
                        Courier: {selectedOrder.fulfillment.deliveryProvider}
                      </p>
                    )}
                    {selectedOrder.fulfillment?.trackingNumber && (
                      <p className="font-mono text-slate-700">
                        Tracking: {selectedOrder.fulfillment.trackingNumber}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200/80 p-4 space-y-1.5 text-xs">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      Shipping / Contact
                    </p>
                    {selectedOrder.address ? (
                      <>
                        <p className="text-slate-700 font-medium">
                          {selectedOrder.address.recipientName} •{" "}
                          {selectedOrder.address.phone}
                        </p>
                        <p className="text-slate-500">
                          {[
                            selectedOrder.address.specificAddress,
                            selectedOrder.address.woreda
                              ? `Woreda ${selectedOrder.address.woreda}`
                              : null,
                            selectedOrder.address.subCity,
                            selectedOrder.address.city,
                            selectedOrder.address.region,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </>
                    ) : (
                      <p className="text-slate-500">
                        {selectedOrder.customerName} •{" "}
                        {selectedOrder.customerPhone}
                      </p>
                    )}
                    {selectedOrder.customerNote && (
                      <p className="text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mt-1">
                        Note: {selectedOrder.customerNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Dispatch / Status Action Controls */}
                {((NEXT_STATUS_OPTIONS[selectedOrder.orderStatus]?.length ?? 0) >
                  0 ||
                  (selectedOrder.orderStatus !== "CANCELLED" &&
                    selectedOrder.paymentStatus === "PENDING" &&
                    (selectedOrder.payments?.[0]?.paymentMethod ===
                      "CASH_ON_DELIVERY" ||
                      selectedOrder.payments?.[0]?.paymentMethod ===
                        "CASH_AT_PICKUP"))) && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Update Fulfillment & Status
                    </p>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Input
                        value={deliveryProvider}
                        onChange={(e) => setDeliveryProvider(e.target.value)}
                        placeholder="Delivery provider (optional)"
                        className="h-9 bg-white text-xs"
                      />
                      <Input
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Tracking number (optional)"
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <Input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Internal note for status history (optional)"
                      className="h-9 bg-white text-xs"
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {selectedOrder.orderStatus !== "CANCELLED" &&
                        selectedOrder.paymentStatus === "PENDING" &&
                        (selectedOrder.payments?.[0]?.paymentMethod ===
                          "CASH_ON_DELIVERY" ||
                          selectedOrder.payments?.[0]?.paymentMethod ===
                            "CASH_AT_PICKUP") && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="gap-1.5"
                            onClick={() =>
                              void handleMarkPaid(selectedOrder.orderId)
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            Mark Cash Paid
                          </Button>
                        )}

                      {(NEXT_STATUS_OPTIONS[selectedOrder.orderStatus] ?? []).map(
                        (next) => (
                          <Button
                            key={next}
                            size="sm"
                            variant={
                              next === "CANCELLED" ? "destructive" : "default"
                            }
                            onClick={() =>
                              void handleTransition(
                                selectedOrder.orderId,
                                next,
                                true
                              )
                            }
                          >
                            {next.replace(/_/g, " ")}
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Status Timeline */}
                {selectedOrder.statusHistory &&
                  selectedOrder.statusHistory.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Status History
                      </p>
                      <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-xs">
                        {selectedOrder.statusHistory.map((h) => (
                          <div
                            key={h.historyId}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                          >
                            <div>
                              <span className="font-semibold text-slate-900">
                                {h.newStatus.replace(/_/g, " ")}
                              </span>
                              {h.note && (
                                <span className="text-slate-500">
                                  {" "}
                                  — {h.note}
                                </span>
                              )}
                            </div>
                            <span className="text-slate-400">
                              {formatDate(h.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
