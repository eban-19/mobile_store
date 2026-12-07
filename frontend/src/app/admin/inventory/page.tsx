"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Boxes, History, MapPin, Plus, Smartphone } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminInventoryItem,
  InventoryMovement,
  ProductListItem,
  SerializedDevice,
  StoreLocation,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

export default function AdminInventoryPage() {
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [inventory, setInventory] = useState<AdminInventoryItem[]>([]);
  const [devices, setDevices] = useState<SerializedDevice[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);

  const [actionTab, setActionTab] = useState<"imei" | "qty" | "branch">("imei");
  const [viewTab, setViewTab] = useState<"stock" | "devices" | "movements">(
    "stock"
  );

  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locPhone, setLocPhone] = useState("");

  const [qtyVariantId, setQtyVariantId] = useState("");
  const [qtyLocationId, setQtyLocationId] = useState("");
  const [qtyAmount, setQtyAmount] = useState("1");

  const [imeiVariantId, setImeiVariantId] = useState("");
  const [imeiLocationId, setImeiLocationId] = useState("");
  const [imei1, setImei1] = useState("");
  const [imei2, setImei2] = useState("");
  const [serialNumber, setSerialNumber] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quantityVariants = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.status !== "ARCHIVED" && p.inventoryTrackingType === "QUANTITY"
        )
        .flatMap((p) =>
          p.variants.map((v) => ({
            variantId: v.variantId,
            label: `${p.name} — ${v.sku}`,
          }))
        ),
    [products]
  );

  const imeiVariants = useMemo(
    () =>
      products
        .filter(
          (p) => p.status !== "ARCHIVED" && p.inventoryTrackingType === "IMEI"
        )
        .flatMap((p) =>
          p.variants.map((v) => ({
            variantId: v.variantId,
            label: `${p.name} — ${v.sku}`,
          }))
        ),
    [products]
  );

  const loadData = useCallback(async () => {
    try {
      const [locRes, prodRes, invRes, devRes, movRes] = await Promise.all([
        adminApi.listLocations(),
        adminApi.listProducts({ page: 1, limit: 50 }),
        adminApi.listInventory({ page: 1, limit: 50 }),
        adminApi.listDevices({ page: 1, limit: 30 }),
        adminApi.listMovements({ page: 1, limit: 20 }),
      ]);
      setLocations(locRes.data);
      setProducts(prodRes.data);
      setInventory(invRes.data);
      setDevices(devRes.data);
      setMovements(movRes.data);

      if (!qtyLocationId && locRes.data[0]) {
        setQtyLocationId(locRes.data[0].locationId);
      }
      if (!imeiLocationId && locRes.data[0]) {
        setImeiLocationId(locRes.data[0].locationId);
      }
    } catch {
      // Handled gracefully.
    }
  }, [qtyLocationId, imeiLocationId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!qtyVariantId && quantityVariants[0]) {
      setQtyVariantId(quantityVariants[0].variantId);
    }
  }, [qtyVariantId, quantityVariants]);

  useEffect(() => {
    if (!imeiVariantId && imeiVariants[0]) {
      setImeiVariantId(imeiVariants[0].variantId);
    }
  }, [imeiVariantId, imeiVariants]);

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.createLocation({
        name: locName.trim(),
        address: locAddress.trim(),
        phone: locPhone.trim() || null,
      });
      setLocName("");
      setLocAddress("");
      setLocPhone("");
      setFeedback("Store branch created.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create store branch."
      );
    }
  };

  const handleReceiveQuantity = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.receiveQuantityInventory({
        variantId: qtyVariantId,
        locationId: qtyLocationId,
        quantity: Number(qtyAmount),
      });
      setQtyAmount("1");
      setFeedback("Quantity stock received.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to receive quantity stock."
      );
    }
  };

  const handleReceiveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.receiveDevices({
        variantId: imeiVariantId,
        locationId: imeiLocationId,
        devices: [
          {
            imei1: imei1.trim(),
            imei2: imei2.trim() || null,
            serialNumber: serialNumber.trim() || null,
          },
        ],
      });
      setImei1("");
      setImei2("");
      setSerialNumber("");
      setFeedback("Serialized IMEI device received and added to stock.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to receive serialized device."
      );
    }
  };

  const handleToggleDeviceStatus = async (
    deviceId: string,
    nextStatus: "AVAILABLE" | "DAMAGED"
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateDeviceStatus(deviceId, { status: nextStatus });
      setFeedback(`Device status updated to ${nextStatus}.`);
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update device status."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          Inventory & Branches
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Receive serialized IMEIs or quantity stock across store branches
        </p>
      </div>

      {locations.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No store branches exist yet. Switch to <strong>Add Branch</strong>{" "}
          to create your first location so you can receive stock.
        </div>
      )}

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

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Segmented Action Panel */}
        <section className="lg:col-span-5 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: "imei" as const, label: "IMEI Unit", icon: Smartphone },
              { id: "qty" as const, label: "Quantity", icon: Boxes },
              { id: "branch" as const, label: "Branch", icon: MapPin },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = actionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActionTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {actionTab === "imei" && (
            <form onSubmit={handleReceiveDevice} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Product Variant (IMEI)
                </label>
                <select
                  required
                  value={imeiVariantId}
                  onChange={(e) => setImeiVariantId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {imeiVariants.length === 0 ? (
                    <option value="">No IMEI variants found</option>
                  ) : (
                    imeiVariants.map((v) => (
                      <option key={v.variantId} value={v.variantId}>
                        {v.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Branch
                </label>
                <select
                  required
                  value={imeiLocationId}
                  onChange={(e) => setImeiLocationId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {locations.length === 0 ? (
                    <option value="">Create a branch first</option>
                  ) : (
                    locations.map((loc) => (
                      <option key={loc.locationId} value={loc.locationId}>
                        {loc.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  IMEI 1 *
                </label>
                <Input
                  required
                  minLength={8}
                  maxLength={20}
                  value={imei1}
                  onChange={(e) => setImei1(e.target.value)}
                  placeholder="356938035643801"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    IMEI 2 (Optional)
                  </label>
                  <Input
                    value={imei2}
                    onChange={(e) => setImei2(e.target.value)}
                    placeholder="Secondary IMEI"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Serial Number
                  </label>
                  <Input
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Optional SN"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={imeiVariants.length === 0 || locations.length === 0}
                className="w-full"
              >
                Receive IMEI Device
              </Button>
            </form>
          )}

          {actionTab === "qty" && (
            <form onSubmit={handleReceiveQuantity} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Product Variant (Quantity)
                </label>
                <select
                  required
                  value={qtyVariantId}
                  onChange={(e) => setQtyVariantId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {quantityVariants.length === 0 ? (
                    <option value="">No QUANTITY variants found</option>
                  ) : (
                    quantityVariants.map((v) => (
                      <option key={v.variantId} value={v.variantId}>
                        {v.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Branch
                </label>
                <select
                  required
                  value={qtyLocationId}
                  onChange={(e) => setQtyLocationId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {locations.length === 0 ? (
                    <option value="">Create a branch first</option>
                  ) : (
                    locations.map((loc) => (
                      <option key={loc.locationId} value={loc.locationId}>
                        {loc.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Quantity to Add
                </label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={qtyAmount}
                  onChange={(e) => setQtyAmount(e.target.value)}
                  placeholder="10"
                />
              </div>
              <Button
                type="submit"
                disabled={quantityVariants.length === 0 || locations.length === 0}
                className="w-full"
              >
                Receive Quantity Stock
              </Button>
            </form>
          )}

          {actionTab === "branch" && (
            <form onSubmit={handleCreateLocation} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Branch Name *
                </label>
                <Input
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="Bole Main Branch"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Address *
                </label>
                <Input
                  required
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="Cameroon St, Addis Ababa"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Phone (Optional)
                </label>
                <Input
                  value={locPhone}
                  onChange={(e) => setLocPhone(e.target.value)}
                  placeholder="+251 9..."
                />
              </div>
              <Button type="submit" className="w-full gap-1.5">
                <Plus className="h-4 w-4" />
                Save Branch
              </Button>
            </form>
          )}
        </section>

        {/* Right: Tabbed Stock & Log Viewer */}
        <section className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3 overflow-x-auto no-scrollbar">
            {[
              { id: "stock" as const, label: `Branch Stock (${inventory.length})`, icon: Boxes },
              { id: "devices" as const, label: `IMEI Devices (${devices.length})`, icon: Smartphone },
              { id: "movements" as const, label: `Movements (${movements.length})`, icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = viewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-slate-950 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {viewTab === "stock" && (
            <>
              {inventory.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No inventory rows yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 px-4">Product & SKU</th>
                        <th className="py-2.5 px-4">Branch</th>
                        <th className="py-2.5 px-4">Avail</th>
                        <th className="py-2.5 px-4">Total</th>
                        <th className="py-2.5 px-4">Reserved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {inventory.map((row) => (
                        <tr
                          key={row.inventoryId}
                          className="hover:bg-slate-50/60"
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-950">
                              {row.variant.product.name}
                            </p>
                            <p className="font-mono text-xs text-slate-500">
                              {row.variant.sku} •{" "}
                              {row.variant.product.inventoryTrackingType}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {row.location.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                            <Badge variant="success">
                              {row.availableQuantity}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                            {row.quantity}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                            {row.reservedQuantity > 0 ? (
                              <Badge variant="warning">
                                {row.reservedQuantity}
                              </Badge>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {viewTab === "devices" && (
            <>
              {devices.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No serialized devices received yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 px-4">Product</th>
                        <th className="py-2.5 px-4">IMEI / Serial</th>
                        <th className="py-2.5 px-4">Branch</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {devices.map((dev) => (
                        <tr key={dev.deviceId} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">
                              {dev.variant.product.name}
                            </p>
                            <p className="font-mono text-xs text-slate-500">
                              {dev.variant.sku}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                            <p>{dev.imei1}</p>
                            {(dev.imei2 || dev.serialNumber) && (
                              <p className="text-[11px] text-slate-400">
                                {[dev.imei2, dev.serialNumber]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {dev.location.name}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge
                              variant={
                                dev.status === "AVAILABLE"
                                  ? "success"
                                  : dev.status === "DAMAGED"
                                  ? "destructive"
                                  : "warning"
                              }
                            >
                              {dev.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {dev.status === "AVAILABLE" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  void handleToggleDeviceStatus(
                                    dev.deviceId,
                                    "DAMAGED"
                                  )
                                }
                              >
                                Mark Damaged
                              </Button>
                            )}
                            {dev.status === "DAMAGED" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  void handleToggleDeviceStatus(
                                    dev.deviceId,
                                    "AVAILABLE"
                                  )
                                }
                              >
                                Restore
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {viewTab === "movements" && (
            <>
              {movements.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No stock movements recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 px-4">Product</th>
                        <th className="py-2.5 px-4">Movement</th>
                        <th className="py-2.5 px-4">Qty</th>
                        <th className="py-2.5 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {movements.map((mov) => (
                        <tr
                          key={mov.movementId}
                          className="hover:bg-slate-50/60"
                        >
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900">
                              {mov.variant.product.name}
                            </p>
                            <p className="font-mono text-xs text-slate-500">
                              {mov.variant.sku}
                              {mov.device ? ` • IMEI ${mov.device.imei1}` : ""}
                            </p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge>{mov.movementType}</Badge>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                            {mov.quantity}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(mov.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
