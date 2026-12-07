export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: PaginationMeta;
  errors?: unknown;
}

export interface UserSummary {
  userId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  roles: string[];
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  createdAt?: string;
}

export type CustomerAccountStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface AdminCustomer {
  userId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  status: CustomerAccountStatus;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: {
    addresses: number;
    orders: number;
  };
}

export interface AdminCustomerDetail extends AdminCustomer {
  addresses: Address[];
}

export interface Address {
  addressId: string;
  userId: string;
  label: string | null;
  recipientName: string;
  phone: string;
  region: string | null;
  city: string;
  subCity: string | null;
  woreda: string | null;
  specificAddress: string | null;
  latitude: string | null;
  longitude: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Brand {
  brandId: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  isActive?: boolean;
}

export interface Category {
  categoryId: string;
  parentCategoryId: string | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive?: boolean;
  parent?: {
    categoryId: string;
    name: string;
    slug: string;
  } | null;
}

export interface StoreLocation {
  locationId: string;
  name: string;
  address: string;
  phone: string | null;
  isActive?: boolean;
  _count?: {
    inventories: number;
    serializedDevices: number;
  };
}

export interface AttributeInfo {
  attributeId: string;
  name: string;
  slug: string;
  dataType: "TEXT" | "NUMBER" | "BOOLEAN";
}

export interface AttributeValue {
  attributeValueId: string;
  attributeId: string;
  value: string;
}

export interface AdminAttribute extends AttributeInfo {
  createdAt: string;
  values: AttributeValue[];
  _count?: {
    categories: number;
    specifications: number;
  };
}

export interface CategoryAttributeConfig {
  categoryId: string;
  attributeId: string;
  isVariantAttribute: boolean;
  isFilterable: boolean;
  isRequired: boolean;
  displayOrder: number;
  attribute: AttributeInfo & {
    values: AttributeValue[];
  };
}

export interface ProductImage {
  imageId: string;
  productId: string;
  variantId: string | null;
  imageUrl: string;
  altText: string | null;
  isPrimary: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface ProductModel3D {
  modelId: string;
  productId: string;
  variantId: string | null;
  modelUrl: string;
  format: "GLB" | "GLTF";
  posterImageUrl: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ProductSpecification {
  specificationId: string;
  productId: string;
  attributeId: string;
  value: string;
  displayOrder: number;
  attribute: AttributeInfo;
}

export interface VariantAttributeAssignment {
  variantId: string;
  attributeId: string;
  attributeValueId: string;
  attributeValue: {
    attributeValueId: string;
    attributeId: string;
    value: string;
    attribute: AttributeInfo;
  };
}

export interface ProductVariantSummary {
  variantId: string;
  sku: string;
  price: string;
  compareAtPrice: string | null;
  isActive?: boolean;
  availableQuantity?: number;
  inStock?: boolean;
}

export interface ProductVariantDetail extends ProductVariantSummary {
  productId?: string;
  barcode?: string | null;
  images: ProductImage[];
  models3D: ProductModel3D[];
  attributeValues: VariantAttributeAssignment[];
}

export interface ProductListItem {
  productId: string;
  brandId: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  inventoryTrackingType: "IMEI" | "QUANTITY";
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
  brand: Brand;
  categories: Array<{
    productId: string;
    categoryId: string;
    category: Category;
  }>;
  variants: ProductVariantSummary[];
  images: ProductImage[];
  models3D?: ProductModel3D[];
}

export interface ProductDetail {
  productId: string;
  brandId: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  inventoryTrackingType: "IMEI" | "QUANTITY";
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  updatedAt: string;
  brand: Brand;
  categories: Array<{
    productId: string;
    categoryId: string;
    category: Category;
  }>;
  variants: ProductVariantDetail[];
  specifications: ProductSpecification[];
  images: ProductImage[];
  models3D: ProductModel3D[];
}

export interface CartItem {
  cartItemId: string;
  variantId: string;
  quantity: number;
  unitPrice: string;
  compareAtPrice: string | null;
  lineTotal: string;
  availableQuantity: number;
  availabilityStatus: "AVAILABLE" | "INSUFFICIENT_STOCK" | "UNAVAILABLE";
  variant: {
    variantId: string;
    sku: string;
    isActive: boolean;
    attributes: Array<{
      attributeId: string;
      name: string;
      slug: string;
      value: string;
    }>;
  };
  product: {
    productId: string;
    name: string;
    slug: string;
    status: string;
    brand: {
      brandId: string;
      name: string;
      slug: string;
    };
    imageUrl: string | null;
    altText: string | null;
  };
}

export interface Cart {
  cartId: string | null;
  items: CartItem[];
  summary: {
    itemCount: number;
    totalQuantity: number;
    subtotal: string;
    hasUnavailableItems: boolean;
  };
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_PICKUP"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "PARTIALLY_RETURNED"
  | "RETURNED";

export type OrderPaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export interface OrderItem {
  orderItemId: string;
  orderId: string;
  variantId: string | null;
  productName: string;
  variantDescription: string | null;
  sku: string;
  quantity: number;
  unitPrice: string;
  discountAmount: string;
  lineTotal: string;
  devices?: Array<{
    device: {
      deviceId: string;
      imei1: string;
      imei2: string | null;
      serialNumber: string | null;
      status: string;
    };
  }>;
}

export interface OrderPayment {
  paymentId: string;
  orderId: string;
  paymentMethod: "CHAPA" | "CASH_ON_DELIVERY" | "CASH_AT_PICKUP";
  paymentProvider: string | null;
  transactionReference: string | null;
  amount: string;
  currency: string;
  paymentStatus:
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";
  paidAt: string | null;
  createdAt: string;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  userId: string | null;
  orderStatus: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  subtotal: string;
  discountAmount: string;
  deliveryFee: string;
  totalAmount: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  customerNote: string | null;
  placedAt: string;
  items?: OrderItem[];
  payments?: OrderPayment[];
  address?: {
    recipientName: string;
    phone: string;
    region: string | null;
    city: string;
    subCity: string | null;
    woreda: string | null;
    specificAddress: string | null;
  } | null;
  fulfillment?: {
    fulfillmentId: string;
    locationId: string;
    fulfillmentType: "DELIVERY" | "PICKUP";
    pickupLocationName: string | null;
    pickupLocationAddress: string | null;
    deliveryProvider: string | null;
    trackingNumber: string | null;
    location?: {
      locationId: string;
      name: string;
      address?: string;
      phone?: string | null;
    };
  } | null;
  statusHistory?: Array<{
    historyId: string;
    oldStatus: OrderStatus | null;
    newStatus: OrderStatus;
    note: string | null;
    createdAt: string;
  }>;
  _count?: {
    items: number;
  };
}

export interface CheckoutResponse {
  order: Order;
  payment: OrderPayment;
  chapa: {
    checkoutUrl: string;
    transactionReference: string | null;
  } | null;
}

export interface AdminInventoryItem {
  inventoryId: string;
  variantId: string;
  locationId: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  updatedAt: string;
  location: {
    locationId: string;
    name: string;
    isActive: boolean;
  };
  variant: {
    variantId: string;
    productId: string;
    sku: string;
    price: string;
    isActive: boolean;
    product: {
      productId: string;
      name: string;
      slug: string;
      status: string;
      inventoryTrackingType: "IMEI" | "QUANTITY";
    };
  };
}

export interface SerializedDevice {
  deviceId: string;
  variantId: string;
  locationId: string;
  imei1: string;
  imei2: string | null;
  serialNumber: string | null;
  status:
  | "AVAILABLE"
  | "RESERVED"
  | "SOLD"
  | "DAMAGED"
  | "RETURNED"
  | "IN_TRANSIT";
  receivedAt: string;
  location: { locationId: string; name: string };
  variant: {
    variantId: string;
    sku: string;
    product: { productId: string; name: string };
  };
}

export interface InventoryMovement {
  movementId: string;
  variantId: string;
  deviceId: string | null;
  movementType: string;
  quantity: number;
  referenceNumber: string | null;
  note: string | null;
  createdAt: string;
  variant: {
    variantId: string;
    sku: string;
    product: { productId: string; name: string };
  };
  device: { deviceId: string; imei1: string; status: string } | null;
  fromLocation: { locationId: string; name: string } | null;
  toLocation: { locationId: string; name: string } | null;
  performer: {
    userId: string;
    firstName: string;
    lastName: string;
  } | null;
}

export type HeroVisualMode =
  | "PROCEDURAL_3D"
  | "CUSTOM_MODEL_3D"
  | "IMAGE"
  | "NONE";

export type HeroBackgroundTheme =
  | "AURORA_BLUE"
  | "EMERALD_TECH"
  | "SUNSET_GOLD"
  | "MIDNIGHT_PURPLE";

export interface StorefrontSettings {
  settingId: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  heroVisualMode: HeroVisualMode;
  heroModelUrl: string | null;
  heroImageUrl: string | null;
  backgroundTheme: HeroBackgroundTheme;
  enableParticles: boolean;
  scrollRotationSpeed: string | number;
  updatedAt: string;
}

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ProductReview {
  reviewId: string;
  userId: string;
  productId: string;
  orderItemId: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
  };
  orderItem?: {
    sku: string;
    variantDescription: string | null;
  };
}

export interface ProductReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
}

export interface ReviewEligibility {
  canReview: boolean;
  eligibleItems: Array<{
    orderItemId: string;
    sku: string;
    variantDescription: string | null;
    order: {
      orderNumber: string;
      placedAt: string;
    };
  }>;
  myReviews: Array<{
    reviewId: string;
    orderItemId: string;
    rating: number;
    title: string | null;
    comment: string | null;
    status: ReviewStatus;
    createdAt: string;
  }>;
}

export interface AdminReviewItem {
  reviewId: string;
  userId: string;
  productId: string;
  orderItemId: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  user: {
    userId: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  product: {
    productId: string;
    name: string;
  };
  orderItem: {
    sku: string;
    order: {
      orderNumber: string;
    };
  };
}

export interface AdminReviewCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export interface WishlistItem {
  wishlistItemId: string;
  wishlistId: string;
  productId: string;
  addedAt: string;
  product: ProductListItem;
}

export interface Wishlist {
  wishlistId: string | null;
  name: string;
  items: WishlistItem[];
}

export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export interface AdminCoupon {
  couponId: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: string;
  minimumOrderAmount: string | null;
  maximumDiscount: string | null;
  usageLimit: number | null;
  usageLimitPerUser: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: {
    usages: number;
  };
}

export interface CouponValidationPreview {
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: string;
  subtotal: string;
  promotionDiscount: string;
  couponDiscount: string;
  totalDiscount: string;
  finalTotal: string;
}

export interface StorePromotion {
  promotionId: string;
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
  products: Array<{
    promotionId: string;
    productId: string;
    product: {
      productId: string;
      name: string;
      slug?: string;
    };
  }>;
}

export type StockTransferStatus =
  | "REQUESTED"
  | "APPROVED"
  | "IN_TRANSIT"
  | "RECEIVED"
  | "CANCELLED";

export interface StockTransfer {
  transferId: string;
  transferNumber: string;
  fromLocationId: string;
  toLocationId: string;
  status: StockTransferStatus;
  dispatchedAt: string | null;
  receivedAt: string | null;
  note: string | null;
  createdAt: string;
  fromLocation: { locationId: string; name: string };
  toLocation: { locationId: string; name: string };
  requester?: { userId: string; firstName: string; lastName: string };
  approver?: { userId: string; firstName: string; lastName: string } | null;
  items: Array<{
    transferItemId: string;
    variantId: string;
    quantity: number;
    receivedQuantity: number;
    variant: {
      variantId: string;
      sku: string;
      product: {
        productId: string;
        name: string;
        inventoryTrackingType: "IMEI" | "QUANTITY";
      };
    };
    devices: Array<{
      deviceId: string;
      device: {
        deviceId: string;
        imei1: string;
        serialNumber: string | null;
        status: string;
      };
    }>;
  }>;
}

export type ReturnStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "RECEIVED"
  | "REFUNDED"
  | "CLOSED";

export interface ReturnRequestItem {
  returnItemId: string;
  returnId: string;
  orderItemId: string;
  orderItemDeviceId: string | null;
  quantity: number;
  condition: string | null;
  refundAmount: string | null;
  inspectionNote: string | null;
  orderItem: {
    orderItemId: string;
    variantId: string | null;
    productName: string;
    sku: string;
    quantity: number;
    lineTotal: string;
  };
  orderItemDevice?: {
    device: {
      deviceId: string;
      imei1: string;
      status: string;
    };
  } | null;
}

export interface ReturnRequest {
  returnId: string;
  orderId: string;
  userId: string | null;
  returnNumber: string;
  reason: string;
  description: string | null;
  status: ReturnStatus;
  requestedAt: string;
  reviewedAt: string | null;
  order: {
    orderId: string;
    orderNumber: string;
    orderStatus: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    totalAmount: string;
    customerName: string;
    customerPhone: string;
    fulfillment?: {
      locationId: string;
      fulfillmentType: "DELIVERY" | "PICKUP";
      location?: { locationId: string; name: string };
    } | null;
  };
  user?: {
    userId: string;
    firstName: string;
    lastName: string;
    phone: string;
  } | null;
  items: ReturnRequestItem[];
}

export interface AdminReturnCounts {
  requested: number;
  approved: number;
  received: number;
  refunded: number;
  total: number;
}
