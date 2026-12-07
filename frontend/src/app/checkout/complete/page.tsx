"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { ApiError, paymentsApi } from "@/lib/api";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";

function CheckoutCompleteContent() {
  const searchParams = useSearchParams();
  const txRef = searchParams.get("tx_ref") ?? searchParams.get("trx_ref") ?? "";
  const { refreshCart } = useCart();

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState("Verifying your payment...");
  const [details, setDetails] = useState<{
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    amount: string;
  } | null>(null);

  useEffect(() => {
    if (!txRef) {
      setStatus("error");
      setMessage("Missing payment transaction reference.");
      return;
    }

    paymentsApi
      .verifyChapa(txRef)
      .then((res) => {
        setDetails(res.data);
        if (res.data.paymentStatus === "SUCCESS") {
          setStatus("success");
          setMessage("Your Chapa payment has been verified!");
          void refreshCart();
        } else {
          setStatus("error");
          setMessage(
            `Payment status is ${res.data.paymentStatus}. Please check your order or try again.`
          );
        }
      })
      .catch((error) => {
        setStatus("error");
        setMessage(
          error instanceof ApiError
            ? error.message
            : "Could not verify payment."
        );
      });
  }, [txRef, refreshCart]);

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center space-y-4">
        {status === "loading" && (
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-600" />
        )}
        {status === "success" && (
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        )}
        {status === "error" && (
          <XCircle className="mx-auto h-12 w-12 text-rose-600" />
        )}

        <h1 className="text-xl font-bold text-slate-950">{message}</h1>

        {details && (
          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700 space-y-1">
            <p>
              Order:{" "}
              <span className="font-mono font-semibold">
                {details.orderNumber}
              </span>
            </p>
            <p>
              Amount:{" "}
              <span className="font-mono font-semibold">
                {formatPrice(details.amount)}
              </span>
            </p>
            <p>Order Status: {details.orderStatus}</p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/account">
            <Button>Go to Account</Button>
          </Link>
          <Link href="/products">
            <Button variant="outline">Back to Shop</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutCompletePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-14 text-center text-sm text-slate-500">
          Loading payment result...
        </div>
      }
    >
      <CheckoutCompleteContent />
    </Suspense>
  );
}
