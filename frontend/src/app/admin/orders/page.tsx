"use client";

import React, { useCallback, useEffect, useState } from "react";
import { adminApi, ApiError } from "@/lib/api";
import type { Order } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice } from "@/lib/utils";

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
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleTransition = async (orderId: string, nextStatus: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateOrderStatus(orderId, { orderStatus: nextStatus });
      setFeedback(`Order moved to ${nextStatus}.`);
      await loadOrders();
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
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to mark payment as paid."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Orders</h1>
          <p className="text-sm text-slate-500">
            Manage fulfillment, cash payments, and order status transitions
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All Order Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="READY_FOR_PICKUP">READY_FOR_PICKUP</option>
          <option value="SHIPPED">SHIPPED</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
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

      <div className="space-y-3">
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No orders found.
          </div>
        ) : (
          orders.map((order) => {
            const nextOptions = NEXT_STATUS_OPTIONS[order.orderStatus] ?? [];
            const latestPayment = order.payments?.[0];
            const canMarkCashPaid =
              order.orderStatus !== "CANCELLED" &&
              order.paymentStatus === "PENDING" &&
              (latestPayment?.paymentMethod === "CASH_ON_DELIVERY" ||
                latestPayment?.paymentMethod === "CASH_AT_PICKUP");

            return (
              <div
                key={order.orderId}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono font-bold text-slate-950">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.customerName} ({order.customerPhone}) •{" "}
                      {formatDate(order.placedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{order.orderStatus}</Badge>
                    <Badge
                      variant={
                        order.paymentStatus === "PAID" ? "success" : "warning"
                      }
                    >
                      {order.paymentStatus}
                    </Badge>
                    <span className="font-mono font-bold text-slate-950">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {canMarkCashPaid && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleMarkPaid(order.orderId)}
                    >
                      Mark Cash Paid
                    </Button>
                  )}

                  {nextOptions.map((next) => (
                    <Button
                      key={next}
                      size="sm"
                      variant={next === "CANCELLED" ? "destructive" : "outline"}
                      onClick={() => void handleTransition(order.orderId, next)}
                    >
                      Move to {next.replace(/_/g, " ")}
                    </Button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
