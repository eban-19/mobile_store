"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye, Mail, MapPin, Phone, Search, Users, X } from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  AdminCustomer,
  AdminCustomerDetail,
  CustomerAccountStatus,
  PaginationMeta,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

const STATUS_TABS: Array<{ value: "" | CustomerAccountStatus; label: string }> = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | CustomerAccountStatus>(
    ""
  );
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomerDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCustomers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.listCustomers({
        page,
        limit: 20,
        status: statusFilter || undefined,
        search: searchQuery || undefined,
      });
      setCustomers(res.data);
      setPagination(res.pagination);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to load customers."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const handleOpenDetail = async (customerId: string) => {
    setIsLoadingDetail(true);
    setErrorMsg(null);
    try {
      const res = await adminApi.getCustomer(customerId);
      setSelectedCustomer(res.data);
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to load customer details."
      );
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleStatusChange = async (
    customerId: string,
    nextStatus: CustomerAccountStatus
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    setUpdatingId(customerId);
    try {
      const res = await adminApi.updateCustomerStatus(customerId, nextStatus);
      setFeedback(`Customer status updated to ${nextStatus}.`);
      setCustomers((prev) =>
        prev.map((c) => (c.userId === customerId ? res.data : c))
      );
      if (selectedCustomer?.userId === customerId) {
        setSelectedCustomer((prev) =>
          prev ? { ...prev, status: res.data.status } : null
        );
      }
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to update customer status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const statusBadgeVariant = (status: CustomerAccountStatus) => {
    if (status === "ACTIVE") return "success";
    if (status === "SUSPENDED") return "destructive";
    return "warning";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Customers
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {pagination
              ? `${pagination.total} registered customer${
                  pagination.total === 1 ? "" : "s"
                }`
              : "Manage registered customer accounts, addresses, and status"}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, phone, email..."
            className="h-10 pl-9 bg-white"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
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
          Loading customers...
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            No customers found
          </p>
          <p className="text-xs text-slate-400">
            Try clearing the status filter or search query.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Addresses</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <tr
                    key={customer.userId}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-950">
                        {customer.firstName} {customer.lastName}
                      </p>
                      <p className="text-xs font-mono text-slate-400">
                        ID #{customer.userId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs text-slate-800">
                        {customer.phone}
                      </p>
                      <p className="text-xs text-slate-500">
                        {customer.email || "No email"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {customer._count.orders}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {customer._count.addresses}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(customer.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={statusBadgeVariant(customer.status)}>
                        {customer.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={() => void handleOpenDetail(customer.userId)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        {customer.status !== "ACTIVE" ? (
                          <Button
                            size="sm"
                            disabled={updatingId === customer.userId}
                            onClick={() =>
                              void handleStatusChange(customer.userId, "ACTIVE")
                            }
                          >
                            Activate
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            disabled={updatingId === customer.userId}
                            onClick={() =>
                              void handleStatusChange(
                                customer.userId,
                                "SUSPENDED"
                              )
                            }
                          >
                            Suspend
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Customer Detail Drawer */}
      {(selectedCustomer || isLoadingDetail) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setSelectedCustomer(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  {isLoadingDetail
                    ? "Loading Customer..."
                    : `${selectedCustomer?.firstName} ${selectedCustomer?.lastName}`}
                </h2>
                {selectedCustomer && (
                  <p className="text-xs text-slate-500 font-mono">
                    Customer #{selectedCustomer.userId} • Joined{" "}
                    {formatDate(selectedCustomer.createdAt)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close customer details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedCustomer && (
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Account Summary */}
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Account Status
                    </span>
                    <Badge variant={statusBadgeVariant(selectedCustomer.status)}>
                      {selectedCustomer.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {(["ACTIVE", "INACTIVE", "SUSPENDED"] as const).map(
                      (st) => (
                        <Button
                          key={st}
                          size="sm"
                          variant={
                            selectedCustomer.status === st
                              ? "secondary"
                              : "outline"
                          }
                          disabled={
                            selectedCustomer.status === st ||
                            updatingId === selectedCustomer.userId
                          }
                          onClick={() =>
                            void handleStatusChange(selectedCustomer.userId, st)
                          }
                        >
                          {st}
                        </Button>
                      )
                    )}
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Contact & Activity
                  </p>
                  <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-sm">
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Phone className="h-4 w-4" />
                        Phone
                      </span>
                      <span className="font-mono font-medium text-slate-900">
                        {selectedCustomer.phone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Mail className="h-4 w-4" />
                        Email
                      </span>
                      <span className="text-slate-900">
                        {selectedCustomer.email || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-slate-500">Total Orders</span>
                      <span className="font-mono font-bold text-slate-950">
                        {selectedCustomer._count.orders}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Saved Addresses */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Saved Addresses ({selectedCustomer.addresses.length})
                  </p>
                  {selectedCustomer.addresses.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 text-center">
                      No saved addresses on file.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedCustomer.addresses.map((addr) => (
                        <div
                          key={addr.addressId}
                          className="rounded-xl border border-slate-200/80 p-3.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                              <MapPin className="h-3.5 w-3.5 text-blue-600" />
                              {addr.label || addr.recipientName}
                            </span>
                            {addr.isDefault && (
                              <Badge variant="primary">Default</Badge>
                            )}
                          </div>
                          <p className="text-slate-600">
                            {addr.recipientName} • {addr.phone}
                          </p>
                          <p className="text-slate-500">
                            {[
                              addr.specificAddress,
                              addr.woreda ? `Woreda ${addr.woreda}` : null,
                              addr.subCity,
                              addr.city,
                              addr.region,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
