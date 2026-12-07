"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Boxes,
  Check,
  History,
  MapPin,
  Pencil,
  Plus,
  Power,
  Smartphone,
  Truck,
  X,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminInventoryItem,
  InventoryMovement,
  ProductListItem,
  SerializedDevice,
  StockTransfer,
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
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);

  const [actionTab, setActionTab] = useState<
    "imei" | "qty" | "transfer" | "branch"
  >("imei");
  const [viewTab, setViewTab] = useState<
    "stock" | "devices" | "transfers" | "branches" | "movements"
  >("stock");

  // Add branch state
  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locPhone, setLocPhone] = useState("");

  // Edit branch state
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [editLocName, setEditLocName] = useState("");
  const [editLocAddress, setEditLocAddress] = useState("");
  const [editLocPhone, setEditLocPhone] = useState("");

  // Receive quantity state
  const [qtyVariantId, setQtyVariantId] = useState("");
  const [qtyLocationId, setQtyLocationId] = useState("");
  const [qtyAmount, setQtyAmount] = useState("1");

  // Receive IMEI state
  const [imeiVariantId, setImeiVariantId] = useState("");
  const [imeiLocationId, setImeiLocationId] = useState("");
  const [imei1, setImei1] = useState("");
  const [imei2, setImei2] = useState("");
  const [serialNumber, setSerialNumber] = useState("");

  // Create stock transfer state
  const [transferFromId, setTransferFromId] = useState("");
  const [transferToId, setTransferToId] = useState("");
  const [transferVariantId, setTransferVariantId] = useState("");
  const [transferQty, setTransferQty] = useState("1");
  const [transferDeviceIds, setTransferDeviceIds] = useState<string[]>([]);
  const [transferNote, setTransferNote] = useState("");

  const [busyTransferId, setBusyTransferId] = useState<string | null>(null);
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

  const allTransferVariants = useMemo(
    () =>
      products
        .filter((p) => p.status !== "ARCHIVED")
        .flatMap((p) =>
          p.variants.map((v) => ({
            variantId: v.variantId,
            trackingType: p.inventoryTrackingType,
            label: `${p.name} — ${v.sku} (${p.inventoryTrackingType})`,
          }))
        ),
    [products]
  );

  const selectedTransferVariant = useMemo(
    () =>
      allTransferVariants.find((v) => v.variantId === transferVariantId) ??
      null,
    [allTransferVariants, transferVariantId]
  );

  const availableTransferDevices = useMemo(
    () =>
      devices.filter(
        (d) =>
          d.status === "AVAILABLE" &&
          d.locationId === transferFromId &&
          d.variantId === transferVariantId
      ),
    [devices, transferFromId, transferVariantId]
  );

  const loadData = useCallback(async () => {
    try {
      const [locRes, prodRes, invRes, devRes, trfRes, movRes] =
        await Promise.all([
          adminApi.listLocations(),
          adminApi.listProducts({ page: 1, limit: 50 }),
          adminApi.listInventory({ page: 1, limit: 100 }),
          adminApi.listDevices({ page: 1, limit: 100 }),
          adminApi.listTransfers({ page: 1, limit: 30 }),
          adminApi.listMovements({ page: 1, limit: 30 }),
        ]);

      setLocations(locRes.data);
      setProducts(prodRes.data);
      setInventory(invRes.data);
      setDevices(devRes.data);
      setTransfers(trfRes.data);
      setMovements(movRes.data);

      const activeLocs = locRes.data.filter((l) => l.isActive !== false);
      if (!qtyLocationId && activeLocs[0]) {
        setQtyLocationId(activeLocs[0].locationId);
      }
      if (!imeiLocationId && activeLocs[0]) {
        setImeiLocationId(activeLocs[0].locationId);
      }
      if (!transferFromId && activeLocs[0]) {
        setTransferFromId(activeLocs[0].locationId);
      }
      if (!transferToId && activeLocs[1]) {
        setTransferToId(activeLocs[1].locationId);
      }
    } catch {
      // Handled gracefully.
    }
  }, [qtyLocationId, imeiLocationId, transferFromId, transferToId]);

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

  useEffect(() => {
    if (!transferVariantId && allTransferVariants[0]) {
      setTransferVariantId(allTransferVariants[0].variantId);
    }
  }, [transferVariantId, allTransferVariants]);

  useEffect(() => {
    setTransferDeviceIds([]);
  }, [transferFromId, transferVariantId]);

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

  const handleSaveBranchEdit = async (locationId: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateLocation(locationId, {
        name: editLocName.trim(),
        address: editLocAddress.trim(),
        phone: editLocPhone.trim() || null,
      });
      setEditingLocId(null);
      setFeedback("Branch updated.");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError ? error.message : "Failed to update branch."
      );
    }
  };

  const handleToggleBranchStatus = async (loc: StoreLocation) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminApi.updateLocation(loc.locationId, {
        isActive: !(loc.isActive ?? true),
      });
      setFeedback(
        `Branch "${loc.name}" ${
          loc.isActive === false ? "activated" : "deactivated"
        }.`
      );
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to toggle branch status."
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

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);

    if (!selectedTransferVariant) return;

    try {
      await adminApi.createTransfer({
        fromLocationId: transferFromId,
        toLocationId: transferToId,
        note: transferNote.trim() || null,
        items: [
          selectedTransferVariant.trackingType === "IMEI"
            ? {
                variantId: selectedTransferVariant.variantId,
                deviceIds: transferDeviceIds,
              }
            : {
                variantId: selectedTransferVariant.variantId,
                quantity: Number(transferQty),
              },
        ],
      });
      setTransferDeviceIds([]);
      setTransferQty("1");
      setTransferNote("");
      setFeedback("Stock transfer request created.");
      setViewTab("transfers");
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to create stock transfer."
      );
    }
  };

  const handleTransferAction = async (
    transferId: string,
    action: "dispatch" | "receive" | "cancel"
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    setBusyTransferId(transferId);
    try {
      if (action === "dispatch") {
        await adminApi.dispatchTransfer(transferId);
        setFeedback("Stock transfer dispatched and is now IN TRANSIT.");
      } else if (action === "receive") {
        await adminApi.receiveTransfer(transferId);
        setFeedback("Stock transfer received at destination branch.");
      } else {
        await adminApi.cancelTransfer(transferId);
        setFeedback("Stock transfer cancelled.");
      }
      await loadData();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : `Failed to ${action} transfer.`
      );
    } finally {
      setBusyTransferId(null);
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

  const activeLocations = locations.filter((l) => l.isActive !== false);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          Inventory, Branches & Transfers
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage branches, receive IMEI or quantity stock, and transfer stock
          between locations
        </p>
      </div>

      {locations.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No store branches exist yet. Switch to <strong>Branch</strong> to
          create your first location so you can receive stock.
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
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
            {[
              { id: "imei" as const, label: "IMEI", icon: Smartphone },
              { id: "qty" as const, label: "Qty", icon: Boxes },
              {
                id: "transfer" as const,
                label: "Transfer",
                icon: ArrowLeftRight,
              },
              { id: "branch" as const, label: "Branch", icon: MapPin },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = actionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActionTab(tab.id)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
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
                  {activeLocations.length === 0 ? (
                    <option value="">Create an active branch first</option>
                  ) : (
                    activeLocations.map((loc) => (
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
                disabled={
                  imeiVariants.length === 0 || activeLocations.length === 0
                }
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
                  {activeLocations.length === 0 ? (
                    <option value="">Create an active branch first</option>
                  ) : (
                    activeLocations.map((loc) => (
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
                disabled={
                  quantityVariants.length === 0 || activeLocations.length === 0
                }
                className="w-full"
              >
                Receive Quantity Stock
              </Button>
            </form>
          )}

          {actionTab === "transfer" && (
            <form onSubmit={handleCreateTransfer} className="space-y-3">
              {activeLocations.length < 2 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Add at least <strong>2 active branches</strong> to transfer
                  stock between locations.
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    From Branch *
                  </label>
                  <select
                    required
                    value={transferFromId}
                    onChange={(e) => setTransferFromId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {activeLocations.map((loc) => (
                      <option key={loc.locationId} value={loc.locationId}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    To Branch *
                  </label>
                  <select
                    required
                    value={transferToId}
                    onChange={(e) => setTransferToId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Select destination</option>
                    {activeLocations
                      .filter((l) => l.locationId !== transferFromId)
                      .map((loc) => (
                        <option key={loc.locationId} value={loc.locationId}>
                          {loc.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Product Variant *
                </label>
                <select
                  required
                  value={transferVariantId}
                  onChange={(e) => setTransferVariantId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {allTransferVariants.map((v) => (
                    <option key={v.variantId} value={v.variantId}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              {selectedTransferVariant?.trackingType === "IMEI" ? (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Select Available IMEI Unit(s) ({transferDeviceIds.length}{" "}
                    selected)
                  </label>
                  {availableTransferDevices.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                      No AVAILABLE IMEI devices for this variant at the source
                      branch.
                    </p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                      {availableTransferDevices.map((d) => {
                        const checked = transferDeviceIds.includes(d.deviceId);
                        return (
                          <label
                            key={d.deviceId}
                            className="flex items-center gap-2 px-3 py-2 text-xs font-mono hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setTransferDeviceIds((prev) =>
                                  prev.includes(d.deviceId)
                                    ? prev.filter((id) => id !== d.deviceId)
                                    : [...prev, d.deviceId]
                                )
                              }
                            />
                            <span>{d.imei1}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Quantity to Transfer *
                  </label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={transferQty}
                    onChange={(e) => setTransferQty(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Transfer Note (Optional)
                </label>
                <Input
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Restocking branch"
                />
              </div>

              <Button
                type="submit"
                disabled={
                  activeLocations.length < 2 ||
                  !transferToId ||
                  (selectedTransferVariant?.trackingType === "IMEI" &&
                    transferDeviceIds.length === 0)
                }
                className="w-full gap-1.5"
              >
                <Truck className="h-4 w-4" />
                Create Stock Transfer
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

        {/* Right: Tabbed Explorer */}
        <section className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3 overflow-x-auto no-scrollbar">
            {[
              {
                id: "stock" as const,
                label: `Stock (${inventory.length})`,
                icon: Boxes,
              },
              {
                id: "devices" as const,
                label: `IMEIs (${devices.length})`,
                icon: Smartphone,
              },
              {
                id: "transfers" as const,
                label: `Transfers (${transfers.length})`,
                icon: ArrowLeftRight,
              },
              {
                id: "branches" as const,
                label: `Branches (${locations.length})`,
                icon: MapPin,
              },
              {
                id: "movements" as const,
                label: `Movements (${movements.length})`,
                icon: History,
              },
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

          {viewTab === "transfers" && (
            <>
              {transfers.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No branch stock transfers yet. Use the{" "}
                  <strong>Transfer</strong> tab on the left to move stock
                  between branches.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 px-4">Transfer #</th>
                        <th className="py-2.5 px-4">Route</th>
                        <th className="py-2.5 px-4">Items</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transfers.map((trf) => (
                        <tr
                          key={trf.transferId}
                          className="hover:bg-slate-50/60"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-mono text-xs font-bold text-slate-950">
                              {trf.transferNumber}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatDate(trf.createdAt)}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs whitespace-nowrap">
                            <span className="font-medium text-slate-800">
                              {trf.fromLocation.name}
                            </span>{" "}
                            →{" "}
                            <span className="font-medium text-blue-700">
                              {trf.toLocation.name}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            {trf.items.map((item) => (
                              <div key={item.transferItemId}>
                                <span className="font-medium text-slate-900">
                                  {item.variant.product.name}
                                </span>{" "}
                                <span className="font-mono text-slate-500">
                                  ({item.variant.sku}) × {item.quantity}
                                </span>
                              </div>
                            ))}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge
                              variant={
                                trf.status === "RECEIVED"
                                  ? "success"
                                  : trf.status === "CANCELLED"
                                  ? "destructive"
                                  : trf.status === "IN_TRANSIT"
                                  ? "primary"
                                  : "warning"
                              }
                            >
                              {trf.status.replace(/_/g, " ")}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {(trf.status === "REQUESTED" ||
                                trf.status === "APPROVED") && (
                                <Button
                                  size="sm"
                                  disabled={busyTransferId === trf.transferId}
                                  onClick={() =>
                                    void handleTransferAction(
                                      trf.transferId,
                                      "dispatch"
                                    )
                                  }
                                >
                                  Dispatch
                                </Button>
                              )}
                              {trf.status === "IN_TRANSIT" && (
                                <Button
                                  size="sm"
                                  disabled={busyTransferId === trf.transferId}
                                  onClick={() =>
                                    void handleTransferAction(
                                      trf.transferId,
                                      "receive"
                                    )
                                  }
                                >
                                  Receive
                                </Button>
                              )}
                              {trf.status !== "RECEIVED" &&
                                trf.status !== "CANCELLED" && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={busyTransferId === trf.transferId}
                                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                    onClick={() =>
                                      void handleTransferAction(
                                        trf.transferId,
                                        "cancel"
                                      )
                                    }
                                  >
                                    Cancel
                                  </Button>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {viewTab === "branches" && (
            <>
              {locations.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No store branches created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 px-4">Branch</th>
                        <th className="py-2.5 px-4">Address & Phone</th>
                        <th className="py-2.5 px-4">Stock Rows</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {locations.map((loc) => {
                        const isEditing = editingLocId === loc.locationId;
                        return (
                          <React.Fragment key={loc.locationId}>
                            <tr className="hover:bg-slate-50/60">
                              <td className="py-3 px-4 font-semibold text-slate-950 whitespace-nowrap">
                                {loc.name}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600">
                                <p>{loc.address}</p>
                                {loc.phone && (
                                  <p className="font-mono text-slate-400">
                                    {loc.phone}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                                {loc._count?.inventories ?? 0} SKUs •{" "}
                                {loc._count?.serializedDevices ?? 0} IMEIs
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <Badge
                                  variant={
                                    loc.isActive !== false
                                      ? "success"
                                      : "default"
                                  }
                                >
                                  {loc.isActive !== false ? "Active" : "Hidden"}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isEditing) {
                                        setEditingLocId(null);
                                      } else {
                                        setEditingLocId(loc.locationId);
                                        setEditLocName(loc.name);
                                        setEditLocAddress(loc.address);
                                        setEditLocPhone(loc.phone ?? "");
                                      }
                                    }}
                                    title="Edit branch"
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                  >
                                    {isEditing ? (
                                      <X className="h-4 w-4" />
                                    ) : (
                                      <Pencil className="h-4 w-4" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleToggleBranchStatus(loc)
                                    }
                                    title={
                                      loc.isActive !== false
                                        ? "Deactivate branch"
                                        : "Activate branch"
                                    }
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                  >
                                    <Power className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {isEditing && (
                              <tr className="bg-slate-50/70">
                                <td colSpan={5} className="px-4 py-3">
                                  <div className="grid gap-2 sm:grid-cols-4">
                                    <Input
                                      value={editLocName}
                                      onChange={(e) =>
                                        setEditLocName(e.target.value)
                                      }
                                      placeholder="Branch name"
                                      className="h-9 bg-white text-xs"
                                    />
                                    <Input
                                      value={editLocAddress}
                                      onChange={(e) =>
                                        setEditLocAddress(e.target.value)
                                      }
                                      placeholder="Address"
                                      className="h-9 bg-white text-xs"
                                    />
                                    <Input
                                      value={editLocPhone}
                                      onChange={(e) =>
                                        setEditLocPhone(e.target.value)
                                      }
                                      placeholder="Phone"
                                      className="h-9 bg-white text-xs"
                                    />
                                    <Button
                                      size="sm"
                                      onClick={() =>
                                        void handleSaveBranchEdit(
                                          loc.locationId
                                        )
                                      }
                                      className="gap-1"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      Save
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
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
