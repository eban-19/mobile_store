"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Percent, Plus, Power, Tag, Trash2, X } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminCoupon,
  DiscountType,
  ProductListItem,
  StorePromotion,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatPrice } from "@/lib/utils";

export default function AdminPromotionsPage() {
  const [activeTab, setActiveTab] = useState<"coupons" | "promotions">(
    "coupons"
  );
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [promotions, setPromotions] = useState<StorePromotion[]>([]);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showPromoModal, setShowPromoModal] = useState(false);

  // Coupon form state
  const [couponCode, setCouponCode] = useState("");
  const [couponDesc, setCouponDesc] = useState("");
  const [couponType, setCouponType] = useState<DiscountType>("PERCENTAGE");
  const [couponValue, setCouponValue] = useState("");
  const [couponMinOrder, setCouponMinOrder] = useState("");
  const [couponMaxDiscount, setCouponMaxDiscount] = useState("");
  const [couponUsageLimit, setCouponUsageLimit] = useState("");
  const [couponPerUserLimit, setCouponPerUserLimit] = useState("");
  const [couponStartsAt, setCouponStartsAt] = useState("");
  const [couponExpiresAt, setCouponExpiresAt] = useState("");

  // Promotion form state
  const [promoName, setPromoName] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoType, setPromoType] = useState<DiscountType>("PERCENTAGE");
  const [promoValue, setPromoValue] = useState("");
  const [promoStartsAt, setPromoStartsAt] = useState("");
  const [promoExpiresAt, setPromoExpiresAt] = useState("");
  const [promoProductIds, setPromoProductIds] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [cRes, pRes, prodRes] = await Promise.all([
        adminApi.listCoupons(),
        adminApi.listPromotions(),
        adminApi.listProducts({ page: 1, limit: 50, status: "ACTIVE" }),
      ]);
      setCoupons(cRes.data);
      setPromotions(pRes.data);
      setProducts(prodRes.data);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to load coupons and promotions."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await adminApi.createCoupon({
        code: couponCode.trim().toUpperCase(),
        description: couponDesc.trim() || null,
        discountType: couponType,
        discountValue: Number(couponValue),
        minimumOrderAmount: couponMinOrder ? Number(couponMinOrder) : null,
        maximumDiscount: couponMaxDiscount ? Number(couponMaxDiscount) : null,
        usageLimit: couponUsageLimit ? Number(couponUsageLimit) : null,
        usageLimitPerUser: couponPerUserLimit
          ? Number(couponPerUserLimit)
          : null,
        startsAt: couponStartsAt
          ? new Date(couponStartsAt).toISOString()
          : null,
        expiresAt: couponExpiresAt
          ? new Date(couponExpiresAt).toISOString()
          : null,
      });

      setCouponCode("");
      setCouponDesc("");
      setCouponValue("");
      setCouponMinOrder("");
      setCouponMaxDiscount("");
      setCouponUsageLimit("");
      setCouponPerUserLimit("");
      setCouponStartsAt("");
      setCouponExpiresAt("");
      setShowCouponModal(false);
      setFeedback("Coupon created.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to create coupon."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await adminApi.createPromotion({
        name: promoName.trim(),
        description: promoDesc.trim() || null,
        discountType: promoType,
        discountValue: Number(promoValue),
        startsAt: new Date(promoStartsAt).toISOString(),
        expiresAt: new Date(promoExpiresAt).toISOString(),
        productIds: promoProductIds,
      });

      setPromoName("");
      setPromoDesc("");
      setPromoValue("");
      setPromoStartsAt("");
      setPromoExpiresAt("");
      setPromoProductIds([]);
      setShowPromoModal(false);
      setFeedback("Promotion campaign created.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create promotion."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePromoProduct = (productId: string) => {
    setPromoProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Coupons & Promotions
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create checkout promo codes and scheduled product discount campaigns
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowPromoModal(true)}
            className="gap-1.5"
          >
            <Percent className="h-4 w-4" />
            New Promotion
          </Button>
          <Button onClick={() => setShowCouponModal(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New Coupon
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-slate-200 pb-3">
        {[
          {
            id: "coupons" as const,
            label: `Coupons (${coupons.length})`,
            icon: Tag,
          },
          {
            id: "promotions" as const,
            label: `Promotions (${promotions.length})`,
            icon: Percent,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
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
          Loading coupons and promotions...
        </div>
      ) : activeTab === "coupons" ? (
        coupons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
            <Tag className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No coupons yet</p>
            <p className="text-xs text-slate-400">
              Click &ldquo;New Coupon&rdquo; to create your first checkout
              discount code.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Discount</th>
                    <th className="py-3 px-4">Limits</th>
                    <th className="py-3 px-4">Used</th>
                    <th className="py-3 px-4">Expires</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coupons.map((c) => (
                    <tr key={c.couponId} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-slate-950">
                          {c.code}
                        </p>
                        {c.description && (
                          <p className="text-xs text-slate-500 max-w-xs truncate">
                            {c.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                        {c.discountType === "PERCENTAGE"
                          ? `${Number(c.discountValue)}% OFF`
                          : `${formatPrice(c.discountValue)} OFF`}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {c.minimumOrderAmount
                          ? `Min ${formatPrice(c.minimumOrderAmount)}`
                          : "No min"}
                        {c.maximumDiscount
                          ? ` • Cap ${formatPrice(c.maximumDiscount)}`
                          : ""}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {c._count?.usages ?? 0}
                        {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {c.expiresAt ? formatDate(c.expiresAt) : "Never"}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={c.isActive ? "success" : "default"}>
                          {c.isActive ? "Active" : "Paused"}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              void adminApi
                                .updateCouponStatus(c.couponId, !c.isActive)
                                .then(() => {
                                  setFeedback("Coupon status updated.");
                                  return loadData();
                                })
                                .catch((err) =>
                                  setErrorMsg(
                                    err instanceof ApiError
                                      ? err.message
                                      : "Failed to update coupon."
                                  )
                                )
                            }
                            title={
                              c.isActive ? "Pause coupon" : "Activate coupon"
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void adminApi
                                .deleteCoupon(c.couponId)
                                .then(() => {
                                  setFeedback("Coupon deleted.");
                                  return loadData();
                                })
                                .catch((err) =>
                                  setErrorMsg(
                                    err instanceof ApiError
                                      ? err.message
                                      : "Failed to delete coupon."
                                  )
                                )
                            }
                            title="Delete coupon"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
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
          </div>
        )
      ) : promotions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <Percent className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            No promotions yet
          </p>
          <p className="text-xs text-slate-400">
            Automatic product promotions apply at checkout during their active
            window.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Products</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {promotions.map((promo) => (
                  <tr key={promo.promotionId} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-950">
                        {promo.name}
                      </p>
                      {promo.description && (
                        <p className="text-xs text-slate-500 max-w-xs truncate">
                          {promo.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      {promo.discountType === "PERCENTAGE"
                        ? `${Number(promo.discountValue)}% OFF`
                        : `${formatPrice(promo.discountValue)} OFF`}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {promo.products.length === 0
                        ? "No products linked"
                        : `${promo.products.length} product(s)`}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(promo.startsAt)} →{" "}
                      {formatDate(promo.expiresAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={promo.isActive ? "success" : "default"}>
                        {promo.isActive ? "Active" : "Paused"}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            void adminApi
                              .updatePromotion(promo.promotionId, {
                                isActive: !promo.isActive,
                              })
                              .then(() => {
                                setFeedback("Promotion status updated.");
                                return loadData();
                              })
                          }
                          title={
                            promo.isActive
                              ? "Pause promotion"
                              : "Activate promotion"
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void adminApi
                              .deletePromotion(promo.promotionId)
                              .then(() => {
                                setFeedback("Promotion deleted.");
                                return loadData();
                              })
                          }
                          title="Delete promotion"
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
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
        </div>
      )}

      {/* New Coupon Drawer */}
      {showCouponModal && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => !isSubmitting && setShowCouponModal(false)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleCreateCoupon}
            className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-950">New Coupon</h2>
              <button
                type="button"
                onClick={() => setShowCouponModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Coupon Code *
                </label>
                <Input
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                  className="font-mono uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Description
                </label>
                <Input
                  value={couponDesc}
                  onChange={(e) => setCouponDesc(e.target.value)}
                  placeholder="10% off welcome discount"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Discount Type *
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) =>
                      setCouponType(e.target.value as DiscountType)
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount (ETB)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Discount Value *
                  </label>
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    placeholder={couponType === "PERCENTAGE" ? "10" : "1500"}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Minimum Order (ETB)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Maximum Discount (ETB)
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={couponMaxDiscount}
                    onChange={(e) => setCouponMaxDiscount(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Total Usage Limit
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={couponUsageLimit}
                    onChange={(e) => setCouponUsageLimit(e.target.value)}
                    placeholder="Unlimited"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Limit Per User
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={couponPerUserLimit}
                    onChange={(e) => setCouponPerUserLimit(e.target.value)}
                    placeholder="Unlimited"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Starts At
                  </label>
                  <Input
                    type="datetime-local"
                    value={couponStartsAt}
                    onChange={(e) => setCouponStartsAt(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Expires At
                  </label>
                  <Input
                    type="datetime-local"
                    value={couponExpiresAt}
                    onChange={(e) => setCouponExpiresAt(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCouponModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Create Coupon"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* New Promotion Drawer */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => !isSubmitting && setShowPromoModal(false)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleCreatePromotion}
            className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-950">
                New Promotion Campaign
              </h2>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Campaign Name *
                </label>
                <Input
                  required
                  value={promoName}
                  onChange={(e) => setPromoName(e.target.value)}
                  placeholder="Holiday Flagship Sale"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Description
                </label>
                <Input
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="Limited-time price drop on selected phones"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Discount Type *
                  </label>
                  <select
                    value={promoType}
                    onChange={(e) =>
                      setPromoType(e.target.value as DiscountType)
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount (ETB)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Discount Value *
                  </label>
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={promoValue}
                    onChange={(e) => setPromoValue(e.target.value)}
                    placeholder={promoType === "PERCENTAGE" ? "15" : "3000"}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Starts At *
                  </label>
                  <Input
                    required
                    type="datetime-local"
                    value={promoStartsAt}
                    onChange={(e) => setPromoStartsAt(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Expires At *
                  </label>
                  <Input
                    required
                    type="datetime-local"
                    value={promoExpiresAt}
                    onChange={(e) => setPromoExpiresAt(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Eligible Active Products ({promoProductIds.length} selected)
                </label>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {products.map((p) => {
                    const checked = promoProductIds.includes(p.productId);
                    return (
                      <label
                        key={p.productId}
                        className="flex items-center gap-2.5 px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePromoProduct(p.productId)}
                        />
                        <span className="font-medium text-slate-900">
                          {p.name}
                        </span>
                        <span className="text-slate-400">({p.brand.name})</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPromoModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Create Promotion"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
