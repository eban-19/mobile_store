"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  MapPin,
  Package,
  ShoppingCart,
  Sparkles,
  Users,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import type { Order } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice } from "@/lib/utils";

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState({
    products: 0,
    orders: 0,
    customers: 0,
    locations: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminApi.listProducts({ page: 1, limit: 1 }),
      adminApi.listOrders({ page: 1, limit: 6 }),
      adminApi.listCustomers({ page: 1, limit: 1 }),
      adminApi.listLocations(),
    ])
      .then(([prod, ord, cust, loc]) => {
        setCounts({
          products: prod.pagination?.total ?? prod.data.length,
          orders: ord.pagination?.total ?? ord.data.length,
          customers: cust.pagination?.total ?? cust.data.length,
          locations: loc.data.length,
        });
        setRecentOrders(ord.data);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const stats = [
    {
      label: "Products",
      value: counts.products,
      href: "/admin/products",
      icon: Package,
      iconBg: "bg-blue-50 text-blue-600",
    },
    {
      label: "Orders",
      value: counts.orders,
      href: "/admin/orders",
      icon: ShoppingCart,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Customers",
      value: counts.customers,
      href: "/admin/customers",
      icon: Users,
      iconBg: "bg-violet-50 text-violet-600",
    },
    {
      label: "Branches",
      value: counts.locations,
      href: "/admin/inventory",
      icon: MapPin,
      iconBg: "bg-amber-50 text-amber-600",
    },
  ];

  const quickActions = [
    {
      title: "Manage Products",
      desc: "Create listings, variants, specs, photos & 3D models",
      href: "/admin/products",
      icon: Package,
      tint: "bg-blue-50 text-blue-600",
    },
    {
      title: "Inventory & Branches",
      desc: "Receive branch quantities and track IMEI devices",
      href: "/admin/inventory",
      icon: Boxes,
      tint: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Storefront Hero & 3D",
      desc: "Update homepage headline, 3D model, and visual theme",
      href: "/admin/storefront",
      icon: Sparkles,
      tint: "bg-indigo-50 text-indigo-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Store performance, quick shortcuts, and latest customer orders
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs transition-all hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {item.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${item.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight font-mono text-slate-950">
                {isLoading ? "—" : item.value}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs transition-all hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.tint}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-950 group-hover:text-blue-700 transition-colors">
                    {action.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    {action.desc}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-600 transition-colors mt-1" />
            </Link>
          );
        })}
      </div>

      {/* Recent Orders */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-950">Recent Orders</h2>
            <p className="text-xs text-slate-500">
              Latest customer purchases across delivery and branch pickup
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-400">Loading orders...</div>
        ) : recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No orders placed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Placed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm font-semibold text-slate-950 whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {order.customerName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(order.placedAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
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
                    <td className="py-3 px-4 text-right font-mono text-xs sm:text-sm font-bold text-slate-950 whitespace-nowrap">
                      {formatPrice(order.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
