"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Heart,
  Home,
  LayoutGrid,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User,
  LogOut,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { cn } from "@/lib/utils";

export function StoreShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";
  const { user, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const { wishlist } = useWishlist();
  const [searchTerm, setSearchTerm] = useState(urlSearch);

  useEffect(() => {
    setSearchTerm(urlSearch);
  }, [urlSearch]);

  const isAdminRoute = pathname.startsWith("/admin");

  const navigateWithSearch = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (pathname === "/products") {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        next.set("search", trimmed);
      } else {
        next.delete("search");
      }
      next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `/products?${qs}` : "/products");
      return;
    }

    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  useEffect(() => {
    if (pathname !== "/products") return;
    if (searchTerm.trim() === urlSearch.trim()) return;
    const timer = setTimeout(() => {
      navigateWithSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, pathname, urlSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithSearch(searchTerm);
  };

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const cartCount = cart.summary.totalQuantity;
  const wishlistCount = wishlist.items.length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-slate-950 shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Smartphone className="h-5 w-5" />
            </span>
            <span className="text-base sm:text-lg">Yanol Mobile</span>
          </Link>

          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md items-center relative"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search phones, brands, chargers..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-20 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  if (pathname === "/products") {
                    navigateWithSearch("");
                  }
                }}
                aria-label="Clear search"
                className="absolute right-11 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-1.5 inline-flex h-7 items-center rounded-lg bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Go
            </button>
          </form>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/products"
              className={cn(
                "hidden sm:inline-flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/products")
                  ? "bg-slate-100 text-slate-950"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              Shop
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}

            <Link
              href="/wishlist"
              className={cn(
                "relative inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-sm font-medium transition-colors",
                pathname === "/wishlist"
                  ? "bg-rose-50 text-rose-700"
                  : "text-slate-700 hover:bg-slate-100"
              )}
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              <span className="hidden lg:inline">Saved</span>
              {wishlistCount > 0 && (
                <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-semibold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              className="relative inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              aria-label="Shopping cart"
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-1">
                <Link
                  href="/account"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">{user.firstName}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  aria-label="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>

        {/* Mobile Search Bar */}
        <div className="border-t border-slate-100 px-4 py-2 md:hidden">
          <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search smartphones & accessories..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-20 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  if (pathname === "/products") {
                    navigateWithSearch("");
                  }
                }}
                aria-label="Clear mobile search"
                className="absolute right-11 rounded-md p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Submit mobile search"
              className="absolute right-1.5 inline-flex h-7 items-center rounded-lg bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Go
            </button>
          </form>
        </div>
      </header>

      <main className="flex-1 pb-20 md:pb-8">{children}</main>

      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500">
          <p className="font-medium text-slate-700">
            Yanol Mobile Store — Genuine Smartphones & Accessories
          </p>
          <div className="flex items-center gap-6">
            <Link href="/products" className="hover:text-slate-900">
              Catalog
            </Link>
            <Link href="/cart" className="hover:text-slate-900">
              Cart
            </Link>
            <Link href="/account" className="hover:text-slate-900">
              Account
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center py-2.5 text-[11px] font-medium",
            pathname === "/" ? "text-blue-600" : "text-slate-500"
          )}
        >
          <Home className="h-5 w-5 mb-0.5" />
          Home
        </Link>
        <Link
          href="/products"
          className={cn(
            "flex flex-col items-center justify-center py-2.5 text-[11px] font-medium",
            pathname.startsWith("/products")
              ? "text-blue-600"
              : "text-slate-500"
          )}
        >
          <LayoutGrid className="h-5 w-5 mb-0.5" />
          Shop
        </Link>
        <Link
          href="/cart"
          className={cn(
            "relative flex flex-col items-center justify-center py-2.5 text-[11px] font-medium",
            pathname === "/cart" ? "text-blue-600" : "text-slate-500"
          )}
        >
          <ShoppingBag className="h-5 w-5 mb-0.5" />
          Cart
          {cartCount > 0 && (
            <span className="absolute top-1.5 right-6 inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </Link>
        <Link
          href={user ? "/account" : "/login"}
          className={cn(
            "flex flex-col items-center justify-center py-2.5 text-[11px] font-medium",
            pathname === "/account" || pathname === "/login"
              ? "text-blue-600"
              : "text-slate-500"
          )}
        >
          <User className="h-5 w-5 mb-0.5" />
          {user ? "Account" : "Sign in"}
        </Link>
      </nav>
    </div>
  );
}
