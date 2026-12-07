import type {
  Address,
  AdminAttribute,
  AdminCoupon,
  AdminCustomer,
  AdminCustomerDetail,
  AdminInventoryItem,
  AdminReturnCounts,
  AdminReviewCounts,
  AdminReviewItem,
  ApiResponse,
  Brand,
  Cart,
  Category,
  CategoryAttributeConfig,
  CheckoutResponse,
  CouponValidationPreview,
  CustomerAccountStatus,
  DiscountType,
  InventoryMovement,
  Order,
  PaginationMeta,
  ProductDetail,
  ProductImage,
  ProductListItem,
  ProductModel3D,
  ProductReview,
  ProductReviewSummary,
  ProductSpecification,
  ProductVariantDetail,
  ReturnRequest,
  ReturnStatus,
  ReviewEligibility,
  ReviewStatus,
  SerializedDevice,
  StockTransfer,
  StockTransferStatus,
  StoreLocation,
  StorePromotion,
  StorefrontSettings,
  UserSummary,
  Wishlist,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const isFormData = options.body instanceof FormData;

  const headers: HeadersInit = isFormData
    ? { ...(options.headers ?? {}) }
    : {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | (ApiResponse<T> & { message?: string; errors?: unknown })
    | null;

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors
    );
  }

  return payload;
}

function buildQuery(
  params: Record<string, string | number | boolean | undefined>
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const authApi = {
  me: () => apiRequest<{ user: UserSummary }>("/api/auth/me"),
  login: (body: { identifier: string; password: string }) =>
    apiRequest<{ user: UserSummary }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  register: (body: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
    password: string;
  }) =>
    apiRequest<{ user: UserSummary }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () =>
    apiRequest<unknown>("/api/auth/logout", {
      method: "POST",
    }),
};

export const catalogApi = {
  brands: () => apiRequest<Brand[]>("/api/brands"),
  categories: () => apiRequest<Category[]>("/api/categories"),
  locations: () => apiRequest<StoreLocation[]>("/api/locations"),
};

export const storefrontApi = {
  get: () => apiRequest<StorefrontSettings>("/api/storefront"),
};

export const promotionsApi = {
  getActive: () => apiRequest<StorePromotion[]>("/api/promotions/active"),
  validateCoupon: (code: string) =>
    apiRequest<CouponValidationPreview>("/api/promotions/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
};

export const reviewsApi = {
  listForProduct: (
    productId: string,
    params: { page?: number; limit?: number } = {}
  ) =>
    apiRequest<{
      reviews: ProductReview[];
      summary: ProductReviewSummary;
    }>(`/api/reviews/products/${productId}${buildQuery(params)}`) as Promise<
      ApiResponse<{
        reviews: ProductReview[];
        summary: ProductReviewSummary;
      }> & { pagination: PaginationMeta }
    >,
  getEligibility: (productId: string) =>
    apiRequest<ReviewEligibility>(
      `/api/reviews/products/${productId}/eligibility`
    ),
  create: (
    productId: string,
    body: {
      orderItemId: string;
      rating: number;
      title?: string | null;
      comment?: string | null;
    }
  ) =>
    apiRequest<ProductReview>(`/api/reviews/products/${productId}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const productsApi = {
  list: (params: {
    page?: number;
    limit?: number;
    search?: string;
    brandId?: string;
    categoryId?: string;
    sortBy?: "createdAt" | "name";
    sortOrder?: "asc" | "desc";
  }) =>
    apiRequest<ProductListItem[]>(`/api/products${buildQuery(params)}`) as Promise<
      ApiResponse<ProductListItem[]> & { pagination: PaginationMeta }
    >,
  getById: (productId: string) =>
    apiRequest<ProductDetail>(`/api/products/${productId}`),
};

export const cartApi = {
  get: () => apiRequest<Cart>("/api/cart"),
  addItem: (body: { variantId: string; quantity: number }) =>
    apiRequest<Cart>("/api/cart/items", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateItem: (cartItemId: string, body: { quantity: number }) =>
    apiRequest<Cart>(`/api/cart/items/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  removeItem: (cartItemId: string) =>
    apiRequest<Cart>(`/api/cart/items/${cartItemId}`, {
      method: "DELETE",
    }),
  clear: () =>
    apiRequest<Cart>("/api/cart", {
      method: "DELETE",
    }),
};

export const wishlistApi = {
  get: () => apiRequest<Wishlist>("/api/wishlist"),
  addItem: (productId: string) =>
    apiRequest<Wishlist>(`/api/wishlist/items/${productId}`, {
      method: "POST",
    }),
  removeItem: (productId: string) =>
    apiRequest<Wishlist>(`/api/wishlist/items/${productId}`, {
      method: "DELETE",
    }),
  toggleItem: (productId: string) =>
    apiRequest<{ saved: boolean; wishlist: Wishlist }>(
      `/api/wishlist/items/${productId}/toggle`,
      {
        method: "POST",
      }
    ),
};

export const accountApi = {
  getProfile: () => apiRequest<UserSummary>("/api/account/profile"),
  updateProfile: (body: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    email?: string | null;
  }) =>
    apiRequest<UserSummary>("/api/account/profile", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  changePassword: (body: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiRequest<unknown>("/api/account/password", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  listAddresses: () => apiRequest<Address[]>("/api/account/addresses"),
  createAddress: (body: {
    label?: string | null;
    recipientName: string;
    phone: string;
    region?: string | null;
    city: string;
    subCity?: string | null;
    woreda?: string | null;
    specificAddress?: string | null;
    isDefault?: boolean;
  }) =>
    apiRequest<Address>("/api/account/addresses", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  setDefaultAddress: (addressId: string) =>
    apiRequest<Address>(`/api/account/addresses/${addressId}/default`, {
      method: "PATCH",
    }),
  deleteAddress: (addressId: string) =>
    apiRequest<{ addressId: string }>(`/api/account/addresses/${addressId}`, {
      method: "DELETE",
    }),
};

export const checkoutApi = {
  placeOrder: (body: {
    locationId: string;
    fulfillmentType: "DELIVERY" | "PICKUP";
    paymentMethod: "CHAPA" | "CASH_ON_DELIVERY" | "CASH_AT_PICKUP";
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    customerNote?: string | null;
    couponCode?: string | null;
    addressId?: string;
    address?: {
      recipientName: string;
      phone: string;
      region?: string | null;
      city: string;
      subCity?: string | null;
      woreda?: string | null;
      specificAddress?: string | null;
    };
    returnUrl?: string;
  }) =>
    apiRequest<CheckoutResponse>("/api/checkout", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const ordersApi = {
  list: (params: { page?: number; limit?: number; orderStatus?: string } = {}) =>
    apiRequest<Order[]>(`/api/orders${buildQuery(params)}`),
  getByNumber: (orderNumber: string) =>
    apiRequest<Order>(`/api/orders/${encodeURIComponent(orderNumber)}`),
  cancel: (orderNumber: string, reason?: string) =>
    apiRequest<Order>(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: "POST",
      body: JSON.stringify(reason ? { reason } : {}),
    }),
};

export const returnsApi = {
  listMine: () => apiRequest<ReturnRequest[]>("/api/returns"),
  create: (body: {
    orderNumber: string;
    reason: string;
    description?: string | null;
    items: Array<{
      orderItemId: string;
      quantity: number;
      orderItemDeviceId?: string;
    }>;
  }) =>
    apiRequest<ReturnRequest>("/api/returns", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const paymentsApi = {
  verifyChapa: (txRef: string) =>
    apiRequest<{
      orderNumber: string;
      orderStatus: string;
      paymentStatus: string;
      transactionReference: string;
      amount: string;
      currency: string;
    }>(`/api/payments/chapa/verify/${encodeURIComponent(txRef)}`),
};

export const adminApi = {
  // Products
  listProducts: (params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    brandId?: string;
    categoryId?: string;
  }) =>
    apiRequest<ProductListItem[]>(`/api/admin/products${buildQuery(params)}`),
  getProduct: (productId: string) =>
    apiRequest<ProductDetail>(`/api/admin/products/${productId}`),
  createProduct: (body: {
    brandId: string;
    name: string;
    slug: string;
    shortDescription?: string | null;
    description?: string | null;
    inventoryTrackingType: "IMEI" | "QUANTITY";
    metaTitle?: string | null;
    metaDescription?: string | null;
    categoryIds: string[];
    variants: Array<{
      sku: string;
      barcode?: string | null;
      price: string;
      compareAtPrice?: string | null;
    }>;
  }) =>
    apiRequest<ProductDetail>("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateProduct: (
    productId: string,
    body: {
      brandId?: string;
      name?: string;
      slug?: string;
      shortDescription?: string | null;
      description?: string | null;
      inventoryTrackingType?: "IMEI" | "QUANTITY";
      metaTitle?: string | null;
      metaDescription?: string | null;
      categoryIds?: string[];
    }
  ) =>
    apiRequest<ProductDetail>(`/api/admin/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  updateProductStatus: (productId: string, status: "DRAFT" | "ACTIVE") =>
    apiRequest<{ productId: string; status: string }>(
      `/api/admin/products/${productId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    ),
  archiveProduct: (productId: string) =>
    apiRequest<{ productId: string; status: string }>(
      `/api/admin/products/${productId}/archive`,
      {
        method: "PATCH",
      }
    ),

  // Variants
  listVariants: (productId: string) =>
    apiRequest<ProductVariantDetail[]>(
      `/api/admin/products/${productId}/variants`
    ),
  createVariant: (
    productId: string,
    body: {
      sku: string;
      barcode?: string | null;
      price: string;
      compareAtPrice?: string | null;
    }
  ) =>
    apiRequest<ProductVariantDetail>(
      `/api/admin/products/${productId}/variants`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  updateVariant: (
    productId: string,
    variantId: string,
    body: {
      sku?: string;
      barcode?: string | null;
      price?: string;
      compareAtPrice?: string | null;
    }
  ) =>
    apiRequest<ProductVariantDetail>(
      `/api/admin/products/${productId}/variants/${variantId}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    ),
  updateVariantStatus: (
    productId: string,
    variantId: string,
    isActive: boolean
  ) =>
    apiRequest<ProductVariantDetail>(
      `/api/admin/products/${productId}/variants/${variantId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }
    ),
  replaceVariantAttributes: (
    productId: string,
    variantId: string,
    attributes: Array<{ attributeId: string; attributeValueId: string }>
  ) =>
    apiRequest<ProductVariantDetail>(
      `/api/admin/products/${productId}/variants/${variantId}/attributes`,
      {
        method: "PUT",
        body: JSON.stringify({ attributes }),
      }
    ),

  // Specifications
  listSpecifications: (productId: string) =>
    apiRequest<ProductSpecification[]>(
      `/api/admin/products/${productId}/specifications`
    ),
  replaceSpecifications: (
    productId: string,
    specifications: Array<{
      attributeId: string;
      value: string;
      displayOrder: number;
    }>
  ) =>
    apiRequest<ProductSpecification[]>(
      `/api/admin/products/${productId}/specifications`,
      {
        method: "PUT",
        body: JSON.stringify({ specifications }),
      }
    ),

  // Media & 3D Models
  uploadImages: (productId: string, formData: FormData) =>
    apiRequest<ProductImage[]>(`/api/admin/products/${productId}/images`, {
      method: "POST",
      body: formData,
    }),
  setPrimaryImage: (productId: string, imageId: string) =>
    apiRequest<ProductImage>(
      `/api/admin/products/${productId}/images/${imageId}/primary`,
      { method: "PATCH" }
    ),
  deleteImage: (productId: string, imageId: string) =>
    apiRequest<{ imageId: string }>(
      `/api/admin/products/${productId}/images/${imageId}`,
      { method: "DELETE" }
    ),
  uploadModel3D: (productId: string, formData: FormData) =>
    apiRequest<ProductModel3D>(`/api/admin/products/${productId}/models-3d`, {
      method: "POST",
      body: formData,
    }),
  updateModel3DStatus: (
    productId: string,
    modelId: string,
    isActive: boolean
  ) =>
    apiRequest<ProductModel3D>(
      `/api/admin/products/${productId}/models-3d/${modelId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }
    ),
  deleteModel3D: (productId: string, modelId: string) =>
    apiRequest<{ modelId: string }>(
      `/api/admin/products/${productId}/models-3d/${modelId}`,
      { method: "DELETE" }
    ),

  // Catalog & Attributes
  listBrands: () => apiRequest<Brand[]>("/api/admin/brands"),
  createBrand: (body: {
    name: string;
    slug: string;
    description?: string | null;
    isActive?: boolean;
  }) =>
    apiRequest<Brand>("/api/admin/brands", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateBrand: (brandId: string, body: { isActive?: boolean; name?: string }) =>
    apiRequest<Brand>(`/api/admin/brands/${brandId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteBrand: (brandId: string) =>
    apiRequest<{ brandId: string; name: string }>(
      `/api/admin/brands/${brandId}`,
      { method: "DELETE" }
    ),

  listCategories: () => apiRequest<Category[]>("/api/admin/categories"),
  createCategory: (body: {
    parentCategoryId?: string | null;
    name: string;
    slug: string;
    description?: string | null;
    isActive?: boolean;
  }) =>
    apiRequest<Category>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateCategory: (
    categoryId: string,
    body: { isActive?: boolean; name?: string }
  ) =>
    apiRequest<Category>(`/api/admin/categories/${categoryId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteCategory: (categoryId: string) =>
    apiRequest<{ categoryId: string; name: string }>(
      `/api/admin/categories/${categoryId}`,
      { method: "DELETE" }
    ),
  getCategoryAttributes: (categoryId: string) =>
    apiRequest<CategoryAttributeConfig[]>(
      `/api/admin/categories/${categoryId}/attributes`
    ),
  replaceCategoryAttributes: (
    categoryId: string,
    attributes: Array<{
      attributeId: string;
      isVariantAttribute: boolean;
      isFilterable: boolean;
      isRequired: boolean;
      displayOrder: number;
    }>
  ) =>
    apiRequest<CategoryAttributeConfig[]>(
      `/api/admin/categories/${categoryId}/attributes`,
      {
        method: "PUT",
        body: JSON.stringify({ attributes }),
      }
    ),

  listAttributes: () => apiRequest<AdminAttribute[]>("/api/admin/attributes"),
  createAttribute: (body: {
    name: string;
    slug: string;
    dataType: "TEXT" | "NUMBER" | "BOOLEAN";
  }) =>
    apiRequest<AdminAttribute>("/api/admin/attributes", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  createAttributeValue: (attributeId: string, value: string) =>
    apiRequest<{ attributeValueId: string; value: string }>(
      `/api/admin/attributes/${attributeId}/values`,
      {
        method: "POST",
        body: JSON.stringify({ value }),
      }
    ),

  // Locations & Inventory
  listLocations: () => apiRequest<StoreLocation[]>("/api/admin/locations"),
  createLocation: (body: {
    name: string;
    address: string;
    phone?: string | null;
    isActive?: boolean;
  }) =>
    apiRequest<StoreLocation>("/api/admin/locations", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateLocation: (
    locationId: string,
    body: {
      name?: string;
      address?: string;
      phone?: string | null;
      isActive?: boolean;
    }
  ) =>
    apiRequest<StoreLocation>(`/api/admin/locations/${locationId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  listTransfers: (params: {
    page?: number;
    limit?: number;
    status?: StockTransferStatus | "";
  } = {}) =>
    apiRequest<StockTransfer[]>(`/api/admin/transfers${buildQuery(params)}`),
  createTransfer: (body: {
    fromLocationId: string;
    toLocationId: string;
    note?: string | null;
    items: Array<{
      variantId: string;
      quantity?: number;
      deviceIds?: string[];
    }>;
  }) =>
    apiRequest<StockTransfer>("/api/admin/transfers", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  dispatchTransfer: (transferId: string) =>
    apiRequest<StockTransfer>(`/api/admin/transfers/${transferId}/dispatch`, {
      method: "PATCH",
    }),
  receiveTransfer: (transferId: string) =>
    apiRequest<StockTransfer>(`/api/admin/transfers/${transferId}/receive`, {
      method: "PATCH",
    }),
  cancelTransfer: (transferId: string) =>
    apiRequest<StockTransfer>(`/api/admin/transfers/${transferId}/cancel`, {
      method: "PATCH",
    }),
  listInventory: (params: {
    page?: number;
    limit?: number;
    locationId?: string;
    search?: string;
  } = {}) =>
    apiRequest<AdminInventoryItem[]>(
      `/api/admin/inventory${buildQuery(params)}`
    ),
  receiveQuantityInventory: (body: {
    variantId: string;
    locationId: string;
    quantity: number;
    referenceNumber?: string | null;
    note?: string | null;
  }) =>
    apiRequest<unknown>("/api/admin/inventory/receive", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  adjustQuantityInventory: (body: {
    variantId: string;
    locationId: string;
    direction: "INCREASE" | "DECREASE";
    reason: "STOCK_ADJUSTMENT" | "DAMAGED";
    quantity: number;
    note?: string | null;
  }) =>
    apiRequest<unknown>("/api/admin/inventory/adjust", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listDevices: (params: {
    page?: number;
    limit?: number;
    locationId?: string;
    status?: string;
    search?: string;
  } = {}) =>
    apiRequest<SerializedDevice[]>(
      `/api/admin/inventory/devices${buildQuery(params)}`
    ),
  receiveDevices: (body: {
    variantId: string;
    locationId: string;
    referenceNumber?: string | null;
    devices: Array<{
      imei1: string;
      imei2?: string | null;
      serialNumber?: string | null;
    }>;
  }) =>
    apiRequest<unknown>("/api/admin/inventory/devices", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateDeviceStatus: (
    deviceId: string,
    body: {
      status: "AVAILABLE" | "DAMAGED";
      note?: string | null;
    }
  ) =>
    apiRequest<SerializedDevice>(
      `/api/admin/inventory/devices/${deviceId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    ),
  listMovements: (params: { page?: number; limit?: number } = {}) =>
    apiRequest<InventoryMovement[]>(
      `/api/admin/inventory/movements${buildQuery(params)}`
    ),

  // Orders & Customers
  listOrders: (params: {
    page?: number;
    limit?: number;
    orderStatus?: string;
    paymentStatus?: string;
    search?: string;
  } = {}) =>
    apiRequest<Order[]>(`/api/admin/orders${buildQuery(params)}`),
  getOrder: (orderId: string) =>
    apiRequest<Order>(`/api/admin/orders/${orderId}`),
  updateOrderStatus: (
    orderId: string,
    body: {
      orderStatus: string;
      note?: string;
      deliveryProvider?: string;
      trackingNumber?: string;
    }
  ) =>
    apiRequest<Order>(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  markCashPaymentPaid: (orderId: string, note?: string) =>
    apiRequest<Order>(`/api/admin/orders/${orderId}/payment/mark-paid`, {
      method: "PATCH",
      body: JSON.stringify(note ? { note } : {}),
    }),
  listCustomers: (params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  } = {}) =>
    apiRequest<AdminCustomer[]>(`/api/admin/customers${buildQuery(params)}`) as Promise<
      ApiResponse<AdminCustomer[]> & { pagination: PaginationMeta }
    >,
  getCustomer: (customerId: string) =>
    apiRequest<AdminCustomerDetail>(`/api/admin/customers/${customerId}`),
  updateCustomerStatus: (customerId: string, status: CustomerAccountStatus) =>
    apiRequest<AdminCustomer>(`/api/admin/customers/${customerId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Storefront Appearance
  getStorefront: () => apiRequest<StorefrontSettings>("/api/admin/storefront"),
  updateStorefront: (body: {
    heroBadge?: string;
    heroTitle?: string;
    heroSubtitle?: string;
    primaryCtaLabel?: string;
    primaryCtaHref?: string;
    secondaryCtaLabel?: string | null;
    secondaryCtaHref?: string | null;
    heroVisualMode?: StorefrontSettings["heroVisualMode"];
    backgroundTheme?: StorefrontSettings["backgroundTheme"];
    enableParticles?: boolean;
    scrollRotationSpeed?: number;
  }) =>
    apiRequest<StorefrontSettings>("/api/admin/storefront", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  uploadStorefrontHeroImage: (formData: FormData) =>
    apiRequest<StorefrontSettings>("/api/admin/storefront/hero-image", {
      method: "POST",
      body: formData,
    }),
  deleteStorefrontHeroImage: () =>
    apiRequest<StorefrontSettings>("/api/admin/storefront/hero-image", {
      method: "DELETE",
    }),
  uploadStorefrontHeroModel: (formData: FormData) =>
    apiRequest<StorefrontSettings>("/api/admin/storefront/hero-model", {
      method: "POST",
      body: formData,
    }),
  deleteStorefrontHeroModel: () =>
    apiRequest<StorefrontSettings>("/api/admin/storefront/hero-model", {
      method: "DELETE",
    }),

  // Reviews Moderation
  listReviews: (params: {
    page?: number;
    limit?: number;
    status?: ReviewStatus | "";
    search?: string;
  } = {}) =>
    apiRequest<{
      reviews: AdminReviewItem[];
      counts: AdminReviewCounts;
    }>(`/api/admin/reviews${buildQuery(params)}`) as Promise<
      ApiResponse<{
        reviews: AdminReviewItem[];
        counts: AdminReviewCounts;
      }> & { pagination: PaginationMeta }
    >,
  moderateReview: (reviewId: string, status: "APPROVED" | "REJECTED") =>
    apiRequest<{ reviewId: string; status: ReviewStatus; updatedAt: string }>(
      `/api/admin/reviews/${reviewId}/moderate`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    ),
  deleteReview: (reviewId: string) =>
    apiRequest<{ reviewId: string }>(`/api/admin/reviews/${reviewId}`, {
      method: "DELETE",
    }),

  // Coupons & Promotions
  listCoupons: () =>
    apiRequest<AdminCoupon[]>("/api/admin/promotions/coupons"),
  createCoupon: (body: {
    code: string;
    description?: string | null;
    discountType: DiscountType;
    discountValue: number;
    minimumOrderAmount?: number | null;
    maximumDiscount?: number | null;
    usageLimit?: number | null;
    usageLimitPerUser?: number | null;
    startsAt?: string | null;
    expiresAt?: string | null;
    isActive?: boolean;
  }) =>
    apiRequest<AdminCoupon>("/api/admin/promotions/coupons", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateCouponStatus: (couponId: string, isActive: boolean) =>
    apiRequest<AdminCoupon>(`/api/admin/promotions/coupons/${couponId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
  deleteCoupon: (couponId: string) =>
    apiRequest<{ couponId: string }>(
      `/api/admin/promotions/coupons/${couponId}`,
      {
        method: "DELETE",
      }
    ),
  listPromotions: () => apiRequest<StorePromotion[]>("/api/admin/promotions"),
  createPromotion: (body: {
    name: string;
    description?: string | null;
    discountType: DiscountType;
    discountValue: number;
    startsAt: string;
    expiresAt: string;
    isActive?: boolean;
    productIds: string[];
  }) =>
    apiRequest<StorePromotion>("/api/admin/promotions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updatePromotion: (
    promotionId: string,
    body: { isActive?: boolean; productIds?: string[] }
  ) =>
    apiRequest<StorePromotion>(`/api/admin/promotions/${promotionId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deletePromotion: (promotionId: string) =>
    apiRequest<{ promotionId: string }>(
      `/api/admin/promotions/${promotionId}`,
      {
        method: "DELETE",
      }
    ),

  // Returns & Refunds
  listReturns: (params: {
    page?: number;
    limit?: number;
    status?: ReturnStatus | "";
    search?: string;
  } = {}) =>
    apiRequest<{
      returns: ReturnRequest[];
      counts: AdminReturnCounts;
    }>(`/api/admin/returns${buildQuery(params)}`) as Promise<
      ApiResponse<{
        returns: ReturnRequest[];
        counts: AdminReturnCounts;
      }> & { pagination: PaginationMeta }
    >,
  updateReturnStatus: (
    returnId: string,
    body: {
      status: "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED" | "CLOSED";
      condition?: string | null;
      inspectionNote?: string | null;
      restockItems?: boolean;
    }
  ) =>
    apiRequest<ReturnRequest>(`/api/admin/returns/${returnId}/status`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};
