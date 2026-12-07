"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Box,
  ExternalLink,
  ImageIcon,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { adminApi, ApiError } from "@/lib/api";
import type {
  HeroBackgroundTheme,
  HeroVisualMode,
  StorefrontSettings,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminStorefrontPage() {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  const [settings, setSettings] = useState<StorefrontSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [heroBadge, setHeroBadge] = useState("");
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [primaryCtaLabel, setPrimaryCtaLabel] = useState("");
  const [primaryCtaHref, setPrimaryCtaHref] = useState("");
  const [secondaryCtaLabel, setSecondaryCtaLabel] = useState("");
  const [secondaryCtaHref, setSecondaryCtaHref] = useState("");
  const [heroVisualMode, setHeroVisualMode] =
    useState<HeroVisualMode>("PROCEDURAL_3D");
  const [backgroundTheme, setBackgroundTheme] =
    useState<HeroBackgroundTheme>("AURORA_BLUE");
  const [enableParticles, setEnableParticles] = useState(true);
  const [scrollRotationSpeed, setScrollRotationSpeed] = useState("1.45");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [selectedModel, setSelectedModel] = useState<File | null>(null);
  const [isUploadingModel, setIsUploadingModel] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applySettings = (data: StorefrontSettings) => {
    setSettings(data);
    setHeroBadge(data.heroBadge);
    setHeroTitle(data.heroTitle);
    setHeroSubtitle(data.heroSubtitle);
    setPrimaryCtaLabel(data.primaryCtaLabel);
    setPrimaryCtaHref(data.primaryCtaHref);
    setSecondaryCtaLabel(data.secondaryCtaLabel ?? "");
    setSecondaryCtaHref(data.secondaryCtaHref ?? "");
    setHeroVisualMode(data.heroVisualMode);
    setBackgroundTheme(data.backgroundTheme);
    setEnableParticles(data.enableParticles);
    setScrollRotationSpeed(String(data.scrollRotationSpeed));
  };

  const loadSettings = useCallback(async () => {
    try {
      const res = await adminApi.getStorefront();
      applySettings(res.data);
    } catch {
      setErrorMsg("Could not load storefront settings.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    setErrorMsg(null);

    try {
      const res = await adminApi.updateStorefront({
        heroBadge: heroBadge.trim(),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        primaryCtaLabel: primaryCtaLabel.trim(),
        primaryCtaHref: primaryCtaHref.trim(),
        secondaryCtaLabel: secondaryCtaLabel.trim() || null,
        secondaryCtaHref: secondaryCtaHref.trim() || null,
        heroVisualMode,
        backgroundTheme,
        enableParticles,
        scrollRotationSpeed: Number(scrollRotationSpeed) || 1.45,
      });
      applySettings(res.data);
      setFeedback("Storefront hero & background settings saved.");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to save storefront settings."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadImage = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!selectedImage) {
      imageInputRef.current?.click();
      return;
    }

    setIsUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("image", selectedImage);
      const res = await adminApi.uploadStorefrontHeroImage(fd);
      applySettings(res.data);
      setSelectedImage(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setFeedback("Hero image uploaded and activated.");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to upload hero image."
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleUploadModel = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!selectedModel) {
      modelInputRef.current?.click();
      return;
    }

    setIsUploadingModel(true);
    try {
      const fd = new FormData();
      fd.append("model", selectedModel);
      const res = await adminApi.uploadStorefrontHeroModel(fd);
      applySettings(res.data);
      setSelectedModel(null);
      if (modelInputRef.current) modelInputRef.current.value = "";
      setFeedback("Hero 3D model uploaded and activated.");
    } catch (error) {
      setErrorMsg(
        error instanceof ApiError
          ? error.message
          : "Failed to upload hero 3D model."
      );
    } finally {
      setIsUploadingModel(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Loading storefront appearance settings...
      </div>
    );
  }

  const THEME_SWATCHES: {
    value: HeroBackgroundTheme;
    label: string;
    swatchClass: string;
  }[] = [
    {
      value: "AURORA_BLUE",
      label: "Aurora Blue",
      swatchClass: "bg-gradient-to-br from-blue-500 to-sky-400",
    },
    {
      value: "EMERALD_TECH",
      label: "Emerald Tech",
      swatchClass: "bg-gradient-to-br from-emerald-500 to-teal-400",
    },
    {
      value: "SUNSET_GOLD",
      label: "Sunset Gold",
      swatchClass: "bg-gradient-to-br from-amber-500 to-rose-400",
    },
    {
      value: "MIDNIGHT_PURPLE",
      label: "Midnight Purple",
      swatchClass: "bg-gradient-to-br from-violet-500 to-blue-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            Storefront Hero & 3D
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Customize your homepage headline, 3D visual mode, and theme
          </p>
        </div>

        <Link href="/" target="_blank">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ExternalLink className="h-4 w-4" />
            Preview Storefront
          </Button>
        </Link>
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

      <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Text, Mode & Theme Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5"
      >
        <h2 className="text-base font-bold text-slate-950">
          Hero Content & Animation Controls
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Top Badge
            </label>
            <Input
              required
              value={heroBadge}
              onChange={(e) => setHeroBadge(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Hero Visual Mode
            </label>
            <select
              value={heroVisualMode}
              onChange={(e) =>
                setHeroVisualMode(e.target.value as HeroVisualMode)
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="PROCEDURAL_3D">
                Built-in 3D Flagship Phone (Fastest)
              </option>
              <option value="CUSTOM_MODEL_3D">
                Custom Uploaded 3D Model (.glb / .gltf)
              </option>
              <option value="IMAGE">Custom Hero Image</option>
              <option value="NONE">Animated Background Only</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Hero Headline
            </label>
            <Input
              required
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Hero Subtitle
            </label>
            <textarea
              required
              rows={3}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Primary Button Label
            </label>
            <Input
              required
              value={primaryCtaLabel}
              onChange={(e) => setPrimaryCtaLabel(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Primary Button Link
            </label>
            <Input
              required
              value={primaryCtaHref}
              onChange={(e) => setPrimaryCtaHref(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Secondary Button Label (Optional)
            </label>
            <Input
              value={secondaryCtaLabel}
              onChange={(e) => setSecondaryCtaLabel(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Secondary Button Link
            </label>
            <Input
              value={secondaryCtaHref}
              onChange={(e) => setSecondaryCtaHref(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Animated Background Theme
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {THEME_SWATCHES.map((t) => {
                const selected = backgroundTheme === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setBackgroundTheme(t.value)}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? "border-slate-950 bg-slate-50 ring-1 ring-slate-950"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full shrink-0 ${t.swatchClass}`}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Scroll Rotation Speed ({scrollRotationSpeed}x)
            </label>
            <input
              type="range"
              min="0"
              max="3"
              step="0.05"
              value={scrollRotationSpeed}
              onChange={(e) => setScrollRotationSpeed(e.target.value)}
              className="w-full mt-2 accent-blue-600"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={enableParticles}
            onChange={(e) => setEnableParticles(e.target.checked)}
          />
          Enable animated 3D background particles
        </label>

        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Storefront Settings"}
        </Button>
      </form>

      {/* Media Uploads */}
      <div className="lg:col-span-5 space-y-6">
        {/* Custom Hero Image */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-blue-600" />
              Custom Hero Image
            </h2>
            {settings?.heroImageUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void adminApi
                    .deleteStorefrontHeroImage()
                    .then((r) => applySettings(r.data))
                }
                className="text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            )}
          </div>

          {settings?.heroImageUrl && (
            <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              <Image
                src={settings.heroImageUrl}
                alt="Storefront hero preview"
                fill
                sizes="400px"
                className="object-cover"
              />
            </div>
          )}

          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setSelectedImage(e.target.files?.[0] ?? null)}
            className="hidden"
          />

          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600 truncate">
              {selectedImage
                ? `Selected: ${selectedImage.name}`
                : "JPEG, PNG, or WebP (max 5 MB)"}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => imageInputRef.current?.click()}
            >
              {selectedImage ? "Change Image" : "Choose Image"}
            </Button>
          </div>

          <Button
            type="button"
            disabled={isUploadingImage}
            onClick={() => void handleUploadImage()}
            className="w-full gap-2"
          >
            {isUploadingImage ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {isUploadingImage ? "Uploading Hero Image..." : "Upload Hero Image"}
          </Button>
        </section>

        {/* Custom Hero 3D Model */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <Box className="h-4 w-4 text-blue-600" />
              Custom Hero 3D Model
            </h2>
            {settings?.heroModelUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  void adminApi
                    .deleteStorefrontHeroModel()
                    .then((r) => applySettings(r.data))
                }
                className="text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            )}
          </div>

          {settings?.heroModelUrl && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 flex-1 break-all font-mono text-slate-700">
                {settings.heroModelUrl}
              </span>
              <Badge variant="success" className="shrink-0">Uploaded</Badge>
            </div>
          )}

          <input
            ref={modelInputRef}
            type="file"
            accept=".glb,.gltf"
            onChange={(e) => setSelectedModel(e.target.files?.[0] ?? null)}
            className="hidden"
          />

          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600 truncate">
              {selectedModel
                ? `Selected: ${selectedModel.name} (${(
                    selectedModel.size /
                    (1024 * 1024)
                  ).toFixed(2)} MB)`
                : "Optimized .glb or .gltf (under 10 MB for Cloudinary)"}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => modelInputRef.current?.click()}
            >
              {selectedModel ? "Change 3D File" : "Choose .GLB / .GLTF"}
            </Button>
          </div>

          <Button
            type="button"
            disabled={isUploadingModel}
            onClick={() => void handleUploadModel()}
            className="w-full gap-2"
          >
            {isUploadingModel ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {isUploadingModel
              ? "Uploading 3D Model..."
              : "Upload Hero 3D Model"}
          </Button>
        </section>
      </div>
      </div>
    </div>
  );
}
