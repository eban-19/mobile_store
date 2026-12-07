"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useCart } from "@/components/providers/cart-provider";
import { ApiError } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { cart, isLoading, updateItemQuantity, removeItem, clearCart } =
    useCart();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQuantityChange = async (cartItemId: string, nextQty: number) => {
    if (nextQty < 1) return;
    setBusyId(cartItemId);
    setErrorMsg(null);
    try {
      await updateItemQuantity(cartItemId, nextQty);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update quantity."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (cartItemId: string) => {
    setBusyId(cartItemId);
    setErrorMsg(null);
    try {
      await removeItem(cartItemId);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to remove item."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-950">
          Your cart is empty
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Browse our smartphones and mobile accessories to get started.
        </p>
        <Link href="/products" className="mt-6 inline-block">
          <Button size="lg">Browse Products</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Shopping Cart
          </h1>
          <p className="text-sm text-slate-500">
            {cart.summary.totalQuantity} item
            {cart.summary.totalQuantity === 1 ? "" : "s"} in your cart
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => void clearCart()}
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          Clear Cart
        </Button>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {cart.summary.hasUnavailableItems && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Some items in your cart have insufficient stock or are unavailable.
          Please adjust quantities before checkout.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-3">
          {cart.items.map((item) => {
            const attrText = item.variant.attributes
              .map((a) => `${a.name}: ${a.value}`)
              .join(" • ");

            return (
              <div
                key={item.cartItemId}
                className="flex gap-3.5 sm:gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4"
              >
                <Link
                  href={`/products/${item.product.productId}`}
                  className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                >
                  {item.product.imageUrl ? (
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.altText || item.product.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <Smartphone className="h-7 w-7" />
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        {item.product.brand.name}
                      </p>
                      <Link
                        href={`/products/${item.product.productId}`}
                        className="block truncate text-sm sm:text-base font-semibold text-slate-950 hover:text-blue-700"
                      >
                        {item.product.name}
                      </Link>
                      {attrText && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {attrText}
                        </p>
                      )}
                      <p className="text-[11px] font-mono text-slate-400">
                        SKU: {item.variant.sku}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === item.cartItemId}
                      onClick={() => void handleRemove(item.cartItemId)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-50 px-1">
                      <button
                        type="button"
                        disabled={
                          busyId === item.cartItemId || item.quantity <= 1
                        }
                        onClick={() =>
                          void handleQuantityChange(
                            item.cartItemId,
                            item.quantity - 1
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs sm:text-sm font-semibold font-mono">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={
                          busyId === item.cartItemId ||
                          item.quantity >= item.availableQuantity
                        }
                        onClick={() =>
                          void handleQuantityChange(
                            item.cartItemId,
                            item.quantity + 1
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.availabilityStatus !== "AVAILABLE" && (
                        <Badge variant="destructive">
                          {item.availabilityStatus === "INSUFFICIENT_STOCK"
                            ? `Only ${item.availableQuantity} left`
                            : "Unavailable"}
                        </Badge>
                      )}
                      <span className="text-sm sm:text-base font-bold font-mono text-slate-950">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Order Summary
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({cart.summary.totalQuantity})</span>
                <span className="font-mono">
                  {formatPrice(cart.summary.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="text-slate-500">Calculated at checkout</span>
              </div>
              <div className="border-t border-slate-100 pt-2.5 flex justify-between text-base font-bold text-slate-950">
                <span>Subtotal</span>
                <span className="font-mono">
                  {formatPrice(cart.summary.subtotal)}
                </span>
              </div>
            </div>

            <Link href="/checkout" className="block">
              <Button
                size="lg"
                className="w-full gap-2"
                disabled={cart.summary.hasUnavailableItems}
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
