"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Package, Plus, Trash2, User } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { accountApi, ApiError, ordersApi } from "@/lib/api";
import type { Address, Order } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatPrice } from "@/lib/utils";

export default function AccountPage() {
  const { user, isLoading: authLoading, refreshUser, logout } = useAuth();
  const [tab, setTab] = useState<"orders" | "addresses" | "profile">("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [newCity, setNewCity] = useState("Addis Ababa");
  const [newSubCity, setNewSubCity] = useState("");
  const [newSpecific, setNewSpecific] = useState("");
  const [newLabel, setNewLabel] = useState("Home");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAccountData = useCallback(async () => {
    try {
      const [ordRes, addrRes] = await Promise.all([
        ordersApi.list({ page: 1, limit: 20 }),
        accountApi.listAddresses(),
      ]);
      setOrders(ordRes.data);
      setAddresses(addrRes.data);
    } catch {
      // Ignore unauthenticated errors.
    }
  }, []);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setPhone(user.phone);
      setEmail(user.email ?? "");
      void loadAccountData();
    }
  }, [user, loadAccountData]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await accountApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
      });
      await refreshUser();
      setFeedback("Profile updated successfully.");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to update profile."
      );
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      await accountApi.createAddress({
        label: newLabel.trim() || null,
        recipientName: `${user.firstName} ${user.lastName}`.trim(),
        phone: user.phone,
        city: newCity.trim(),
        subCity: newSubCity.trim() || null,
        specificAddress: newSpecific.trim() || null,
      });
      setNewSubCity("");
      setNewSpecific("");
      await loadAccountData();
      setFeedback("Address saved.");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to add address."
      );
    }
  };

  const handleCancelOrder = async (orderNumber: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await ordersApi.cancel(orderNumber, "Cancelled by customer");
      await loadAccountData();
      setFeedback(`Order ${orderNumber} cancelled.`);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Could not cancel order."
      );
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-950">Sign in required</h1>
        <p className="text-sm text-slate-500">
          Sign in to view your orders, addresses, and profile settings.
        </p>
        <Link href="/login?redirect=/account" className="inline-block">
          <Button size="lg">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">
            Hello, {user.firstName}
          </h1>
          <p className="text-sm text-slate-500">{user.phone}</p>
        </div>

        <Button variant="outline" size="sm" onClick={() => void logout()}>
          Log out
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
            tab === "orders"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Package className="h-4 w-4" />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("addresses")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
            tab === "addresses"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <MapPin className="h-4 w-4" />
          Addresses ({addresses.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
            tab === "profile"
              ? "bg-slate-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <User className="h-4 w-4" />
          Profile
        </button>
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

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              You have not placed any orders yet.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.orderId}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-950">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      Placed {formatDate(order.placedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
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
                      {order.orderStatus}
                    </Badge>
                    <Badge
                      variant={
                        order.paymentStatus === "PAID" ? "success" : "warning"
                      }
                    >
                      Payment: {order.paymentStatus}
                    </Badge>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="divide-y divide-slate-100 text-sm">
                    {order.items.map((item) => (
                      <div
                        key={item.orderItemId}
                        className="py-2 flex justify-between gap-2"
                      >
                        <span className="text-slate-700">
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-mono font-medium">
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <span className="text-sm font-bold font-mono text-slate-950">
                    Total: {formatPrice(order.totalAmount)}
                  </span>
                  {order.orderStatus === "PENDING" &&
                    order.paymentStatus !== "PAID" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCancelOrder(order.orderNumber)}
                      >
                        Cancel Order
                      </Button>
                    )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {addresses.map((addr) => (
              <div
                key={addr.addressId}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {addr.label || "Address"}
                    </span>
                    {addr.isDefault && <Badge variant="success">Default</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void accountApi
                        .deleteAddress(addr.addressId)
                        .then(loadAccountData)
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-slate-700">
                  {addr.city}
                  {addr.subCity ? `, ${addr.subCity}` : ""}
                  {addr.specificAddress ? ` — ${addr.specificAddress}` : ""}
                </p>
                {!addr.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      void accountApi
                        .setDefaultAddress(addr.addressId)
                        .then(loadAccountData)
                    }
                  >
                    Set as default
                  </Button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-blue-600" />
              Add New Address
            </h2>
            <Input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (Home, Work)"
            />
            <Input
              required
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder="City"
            />
            <Input
              value={newSubCity}
              onChange={(e) => setNewSubCity(e.target.value)}
              placeholder="Sub-city (e.g. Bole)"
            />
            <Input
              value={newSpecific}
              onChange={(e) => setNewSpecific(e.target.value)}
              placeholder="Specific address / landmark"
            />
            <Button type="submit" className="w-full">
              Save Address
            </Button>
          </form>
        </div>
      )}

      {tab === "profile" && (
        <form
          onSubmit={handleProfileSave}
          className="max-w-lg rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                First Name
              </label>
              <Input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Last Name
              </label>
              <Input
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Phone
            </label>
            <Input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Email
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit">Save Changes</Button>
        </form>
      )}
    </div>
  );
}
