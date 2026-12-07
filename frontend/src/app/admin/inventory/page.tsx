"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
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
      setFeedback("Store location created.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create store location."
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950">
          Inventory & Branches
        </h1>
        <p className="text-sm text-slate-500">
          Manage branches, receive QUANTITY/IMEI stock, and inspect movement
          history
        </p>
      </div>

      {locations.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No store branches exist yet. Create your first branch using{" "}
          <strong>Add Branch</strong> below, then receive stock for your
          products so they appear <strong>In Stock</strong> on the public store.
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

      {/* Branches + Receive Stock */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreateLocation}
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-slate-950 flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-blue-600" />
            Add Branch
          </h2>
          <Input
            required
            value={locName}
            onChange={(e) => setLocName(e.target.value)}
            placeholder="Branch name (e.g. Bole Main Branch)"
          />
          <Input
            required
            value={locAddress}
            onChange={(e) => setLocAddress(e.target.value)}
            placeholder="Address"
          />
          <Input
            value={locPhone}
            onChange={(e) => setLocPhone(e.target.value)}
            placeholder="Phone (optional)"
          />
          <Button type="submit" className="w-full">
            Save Branch
          </Button>
        </form>

        <form
          onSubmit={handleReceiveQuantity}
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-slate-950">
            Receive QUANTITY Stock
          </h2>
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
          <Input
            type="number"
            min={1}
            required
            value={qtyAmount}
            onChange={(e) => setQtyAmount(e.target.value)}
            placeholder="Quantity"
          />
          <Button
            type="submit"
            disabled={quantityVariants.length === 0 || locations.length === 0}
            className="w-full"
          >
            Receive Quantity
          </Button>
        </form>

        <form
          onSubmit={handleReceiveDevice}
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-slate-950">
            Receive IMEI Device
          </h2>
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
          <Input
            required
            minLength={8}
            maxLength={20}
            value={imei1}
            onChange={(e) => setImei1(e.target.value)}
            placeholder="IMEI 1 (8-20 chars, e.g. 356938035643801)"
          />
          <Input
            value={imei2}
            onChange={(e) => setImei2(e.target.value)}
            placeholder="IMEI 2 (optional)"
          />
          <Input
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            placeholder="Serial number (optional)"
          />
          <Button
            type="submit"
            disabled={imeiVariants.length === 0 || locations.length === 0}
            className="w-full"
          >
            Receive Device
          </Button>
        </form>
      </div>

      {/* Current Inventory */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-950">
            Current Branch Stock
          </h2>
        </div>
        {inventory.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No inventory rows yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {inventory.map((row) => (
              <div
                key={row.inventoryId}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950 break-words">
                    {row.variant.product.name}{" "}
                    <span className="font-mono text-xs text-slate-500">
                      ({row.variant.sku})
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Branch: {row.location.name} • Tracking:{" "}
                    {row.variant.product.inventoryTrackingType}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <Badge variant="success">
                    Available: {row.availableQuantity}
                  </Badge>
                  <Badge>Total: {row.quantity}</Badge>
                  <Badge variant="warning">
                    Reserved: {row.reservedQuantity}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Serialized Devices */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-950">
            Serialized IMEI Devices
          </h2>
        </div>
        {devices.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No serialized devices received yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {devices.map((dev) => (
              <div
                key={dev.deviceId}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {dev.variant.product.name}{" "}
                    <span className="font-mono text-xs text-slate-500">
                      ({dev.variant.sku})
                    </span>
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    IMEI1: {dev.imei1}
                    {dev.imei2 ? ` • IMEI2: ${dev.imei2}` : ""}
                    {dev.serialNumber ? ` • SN: ${dev.serialNumber}` : ""} •{" "}
                    {dev.location.name}
                  </p>
                </div>
                <div className="flex items-center gap-2">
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
                  {dev.status === "AVAILABLE" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void handleToggleDeviceStatus(dev.deviceId, "DAMAGED")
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
                        void handleToggleDeviceStatus(dev.deviceId, "AVAILABLE")
                      }
                    >
                      Restore
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Movements */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-950">
            Recent Inventory Movements
          </h2>
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          {movements.map((mov) => (
            <div
              key={mov.movementId}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
            >
              <div>
                <p className="font-medium text-slate-900">
                  {mov.variant.product.name} ({mov.variant.sku})
                </p>
                <p className="text-xs text-slate-500">
                  {mov.movementType} • Qty {mov.quantity}
                  {mov.device ? ` • IMEI ${mov.device.imei1}` : ""}
                </p>
              </div>
              <span className="text-xs text-slate-400">
                {formatDate(mov.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
