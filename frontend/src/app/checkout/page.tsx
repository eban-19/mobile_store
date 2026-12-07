"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  Store,
  Tag,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import {
  accountApi,
  ApiError,
  catalogApi,
  checkoutApi,
  promotionsApi,
} from "@/lib/api";
import type {
  Address,
  CheckoutResponse,
  CouponValidationPreview,
  StoreLocation,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();

  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [locationId, setLocationId] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<"DELIVERY" | "PICKUP">(
    "DELIVERY"
  );
  const [paymentMethod, setPaymentMethod] = useState<
    "CHAPA" | "CASH_ON_DELIVERY" | "CASH_AT_PICKUP"
  >("CHAPA");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [city, setCity] = useState("Addis Ababa");
  const [subCity, setSubCity] = useState("");
  const [specificAddress, setSpecificAddress] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] =
    useState<CouponValidationPreview | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] =
    useState<CheckoutResponse | null>(null);

  useEffect(() => {
    catalogApi
      .locations()
      .then((res) => {
        setLocations(res.data);
        if (res.data[0]) {
          setLocationId(res.data[0].locationId);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) =>
        prev || `${user.firstName} ${user.lastName}`.trim()
      );
      setCustomerPhone((prev) => prev || user.phone);
      setCustomerEmail((prev) => prev || user.email || "");

      accountApi
        .listAddresses()
        .then((res) => {
          setSavedAddresses(res.data);
          const def = res.data.find((a) => a.isDefault) ?? res.data[0];
          if (def) setSelectedAddressId(def.addressId);
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (fulfillmentType === "PICKUP" && paymentMethod === "CASH_ON_DELIVERY") {
      setPaymentMethod("CASH_AT_PICKUP");
    } else if (
      fulfillmentType === "DELIVERY" &&
      paymentMethod === "CASH_AT_PICKUP"
    ) {
      setPaymentMethod("CASH_ON_DELIVERY");
    }
  }, [fulfillmentType, paymentMethod]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setIsApplyingCoupon(true);
    setCouponError(null);
    try {
      const res = await promotionsApi.validateCoupon(code);
      setAppliedCoupon(res.data);
      setCouponInput(res.data.code);
    } catch (error) {
      setAppliedCoupon(null);
      setCouponError(
        error instanceof ApiError ? error.message : "Invalid coupon code."
      );
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const useSavedAddress =
        fulfillmentType === "DELIVERY" &&
        user !== null &&
        selectedAddressId !== "" &&
        selectedAddressId !== "new";

      const returnUrl = `${window.location.origin}/checkout/complete`;

      const res = await checkoutApi.placeOrder({
        locationId,
        fulfillmentType,
        paymentMethod,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || null,
        customerNote: customerNote.trim() || null,
        ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
        ...(useSavedAddress ? { addressId: selectedAddressId } : {}),
        ...(fulfillmentType === "DELIVERY" && !useSavedAddress
          ? {
              address: {
                recipientName: customerName.trim(),
                phone: customerPhone.trim(),
                city: city.trim(),
                subCity: subCity.trim() || null,
                specificAddress: specificAddress.trim() || null,
              },
            }
          : {}),
        ...(paymentMethod === "CHAPA" ? { returnUrl } : {}),
      });

      await refreshCart();

      if (res.data.chapa?.checkoutUrl) {
        window.location.href = res.data.chapa.checkoutUrl;
        return;
      }

      setConfirmedOrder(res.data);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Checkout failed. Please review your details."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="text-2xl font-bold text-slate-950">
            Order Placed Successfully
          </h1>
          <p className="text-sm text-slate-600">
            Order Number:{" "}
            <span className="font-mono font-semibold text-slate-950">
              {confirmedOrder.order.orderNumber}
            </span>
          </p>
          <p className="text-sm text-slate-600">
            Total:{" "}
            <span className="font-mono font-bold text-slate-950">
              {formatPrice(confirmedOrder.order.totalAmount)}
            </span>{" "}
            • Payment: {confirmedOrder.payment.paymentMethod.replace(/_/g, " ")}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user && (
              <Link href="/account">
                <Button>View My Orders</Button>
              </Link>
            )}
            <Link href="/products">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-950">
          Your cart is empty
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Add products to your cart before proceeding to checkout.
        </p>
        <Button className="mt-5" onClick={() => router.push("/products")}>
          Browse Catalog
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 mb-6">
        Checkout
      </h1>

      {errorMsg && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 space-y-5">
          {/* Customer Contact */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              1. Contact Information
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Full Name *
                </label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Abebe Kebede"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Phone Number *
                </label>
                <Input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+251911223344"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Email {paymentMethod === "CHAPA" ? "*" : "(Optional)"}
              </label>
              <Input
                type="email"
                required={paymentMethod === "CHAPA"}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@example.com"
              />
            </div>
          </section>

          {/* Branch & Fulfillment */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              2. Fulfillment & Branch
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType("DELIVERY")}
                className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm cursor-pointer ${
                  fulfillmentType === "DELIVERY"
                    ? "border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                <Truck className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-semibold">Delivery</p>
                  <p className="text-xs text-slate-500">To your address</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType("PICKUP")}
                className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-sm cursor-pointer ${
                  fulfillmentType === "PICKUP"
                    ? "border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                <Store className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-semibold">Store Pickup</p>
                  <p className="text-xs text-slate-500">Collect in person</p>
                </div>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Fulfillment Branch *
              </label>
              <select
                required
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc.locationId} value={loc.locationId}>
                    {loc.name} — {loc.address}
                  </option>
                ))}
              </select>
            </div>

            {fulfillmentType === "DELIVERY" && (
              <div className="space-y-3 pt-1">
                {savedAddresses.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Delivery Address
                    </label>
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    >
                      {savedAddresses.map((addr) => (
                        <option key={addr.addressId} value={addr.addressId}>
                          {addr.label ? `${addr.label}: ` : ""}
                          {addr.city}
                          {addr.subCity ? `, ${addr.subCity}` : ""}
                          {addr.specificAddress
                            ? ` (${addr.specificAddress})`
                            : ""}
                        </option>
                      ))}
                      <option value="new">Enter a different address</option>
                    </select>
                  </div>
                )}

                {(!user ||
                  savedAddresses.length === 0 ||
                  selectedAddressId === "new") && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        City *
                      </label>
                      <Input
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Sub-city
                      </label>
                      <Input
                        value={subCity}
                        onChange={(e) => setSubCity(e.target.value)}
                        placeholder="e.g. Bole"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Specific Address / Landmark
                      </label>
                      <Input
                        value={specificAddress}
                        onChange={(e) => setSpecificAddress(e.target.value)}
                        placeholder="Street, building, or landmark"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-950">
              3. Payment Method
            </h2>

            <div className="space-y-2">
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "CHAPA"}
                  onChange={() => setPaymentMethod("CHAPA")}
                />
                <CreditCard className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-semibold">Pay Online with Chapa</p>
                  <p className="text-xs text-slate-500">
                    Telebirr, CBE Birr, cards, and mobile banking
                  </p>
                </div>
              </label>

              {fulfillmentType === "DELIVERY" ? (
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "CASH_ON_DELIVERY"}
                    onChange={() => setPaymentMethod("CASH_ON_DELIVERY")}
                  />
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold">Cash on Delivery</p>
                    <p className="text-xs text-slate-500">
                      Pay in cash when your order arrives
                    </p>
                  </div>
                </label>
              ) : (
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "CASH_AT_PICKUP"}
                    onChange={() => setPaymentMethod("CASH_AT_PICKUP")}
                  />
                  <Store className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold">Cash at Pickup</p>
                    <p className="text-xs text-slate-500">
                      Pay at the branch counter when collecting
                    </p>
                  </div>
                </label>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Order Note (Optional)
              </label>
              <Input
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Delivery instructions or pickup time"
              />
            </div>
          </section>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-950">
              Order Review
            </h2>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {cart.items.map((item) => (
                <div
                  key={item.cartItemId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Qty {item.quantity} • {item.variant.sku}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 shrink-0">
                    {formatPrice(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-emerald-800">
                    <Tag className="h-3.5 w-3.5" />
                    <span>
                      Coupon <strong className="font-mono">{appliedCoupon.code}</strong>{" "}
                      applied (-{formatPrice(appliedCoupon.couponDiscount)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput("");
                      setCouponError(null);
                    }}
                    className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                    aria-label="Remove coupon"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Promo / Coupon code"
                      className="h-9 text-xs font-mono uppercase"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isApplyingCoupon || !couponInput.trim()}
                      onClick={() => void handleApplyCoupon()}
                    >
                      {isApplyingCoupon ? "Applying..." : "Apply"}
                    </Button>
                  </div>
                  {couponError && (
                    <p className="text-xs text-rose-600">{couponError}</p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono">
                  {formatPrice(cart.summary.subtotal)}
                </span>
              </div>
              {appliedCoupon && Number(appliedCoupon.totalDiscount) > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span className="font-mono">
                    -{formatPrice(appliedCoupon.totalDiscount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-950">
                <span>Total</span>
                <span className="font-mono">
                  {formatPrice(
                    appliedCoupon
                      ? appliedCoupon.finalTotal
                      : cart.summary.subtotal
                  )}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting || locations.length === 0}
            >
              {isSubmitting
                ? "Processing..."
                : paymentMethod === "CHAPA"
                ? "Continue to Chapa"
                : "Place Order"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
