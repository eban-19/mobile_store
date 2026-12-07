"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Boxes, MapPin, Package, ShoppingCart, Users } from "lucide-react";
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

  useEffect(() => {
    Promise.all([
      adminApi.listProducts({ page: 1, limit: 1 }),
      adminApi.listOrders({ page: 1, limit: 5 }),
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
      .catch(() => {});
  }, []);

  const stats = [
    {
      label: "Total Products",
      value: counts.products,
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Total Orders",
      value: counts.orders,
      href: "/admin/orders",
      icon: ShoppingCart,
    },
    {
      label: "Customers",
      value: counts.customers,
      href: "/admin/orders",
      icon: Users,
    },
    {
      label: "Store Branches",
      value: counts.locations,
      href: "/admin/inventory",
      icon: MapPin,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Dashboard Overview</h1>
        <p className="text-sm text-slate-500">
          Store operations, catalog, inventory, and recent orders
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-blue-300 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{item.label}</span>
                <Icon className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold font-mono text-slate-950">
                {item.value}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/products"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300"
        >
          <Package className="h-6 w-6 text-blue-600" />
          <div>
            <p className="font-semibold text-slate-950">Manage Products</p>
            <p className="text-xs text-slate-500">
              Create drafts, variants, specs, photos & 3D models
            </p>
          </div>
        </Link>
        <Link
          href="/admin/inventory"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300"
        >
          <Boxes className="h-6 w-6 text-emerald-600" />
          <div>
            <p className="font-semibold text-slate-950">Receive Stock & IMEIs</p>
            <p className="text-xs text-slate-500">
              Update branch quantities and serialized phones
            </p>
          </div>
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-950">Recent Orders</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            View all
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <div
                key={order.orderId}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-950">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.customerName} • {formatDate(order.placedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="primary">{order.orderStatus}</Badge>
                  <span className="font-mono font-semibold">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
