import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/providers/auth-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { WishlistProvider } from "@/components/providers/wishlist-provider";
import { StoreShell } from "@/components/layout/store-shell";

export const metadata: Metadata = {
  title: "Yanol Mobile Store — Smartphones & Accessories",
  description:
    "Shop genuine smartphones, chargers, headphones, cases, and power banks with interactive 3D previews and Chapa checkout.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
                <StoreShell>{children}</StoreShell>
              </Suspense>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
