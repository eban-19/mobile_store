-- CreateTable
CREATE TABLE `Brands` (
    `brand_id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `description` TEXT NULL,
    `logo_url` VARCHAR(500) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Brands_name_key`(`name`),
    UNIQUE INDEX `Brands_slug_key`(`slug`),
    PRIMARY KEY (`brand_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Categories` (
    `category_id` BIGINT NOT NULL AUTO_INCREMENT,
    `parent_category_id` BIGINT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `image_url` VARCHAR(500) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Categories_slug_key`(`slug`),
    PRIMARY KEY (`category_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Products` (
    `product_id` BIGINT NOT NULL AUTO_INCREMENT,
    `brand_id` BIGINT NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(220) NOT NULL,
    `short_description` VARCHAR(500) NULL,
    `description` TEXT NULL,
    `inventory_tracking_type` ENUM('IMEI', 'QUANTITY') NOT NULL,
    `status` ENUM('DRAFT', 'ACTIVE', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `meta_title` VARCHAR(255) NULL,
    `meta_description` VARCHAR(500) NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Products_slug_key`(`slug`),
    PRIMARY KEY (`product_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductCategories` (
    `product_id` BIGINT NOT NULL,
    `category_id` BIGINT NOT NULL,
    `assigned_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`product_id`, `category_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductVariants` (
    `variant_id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `sku` VARCHAR(100) NOT NULL,
    `barcode` VARCHAR(100) NULL,
    `price` DECIMAL(12, 2) NOT NULL,
    `compare_at_price` DECIMAL(12, 2) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `ProductVariants_sku_key`(`sku`),
    UNIQUE INDEX `ProductVariants_barcode_key`(`barcode`),
    UNIQUE INDEX `ProductVariants_product_id_variant_id_key`(`product_id`, `variant_id`),
    PRIMARY KEY (`variant_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Attributes` (
    `attribute_id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `data_type` ENUM('TEXT', 'NUMBER', 'BOOLEAN') NOT NULL,
    `created_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Attributes_name_key`(`name`),
    UNIQUE INDEX `Attributes_slug_key`(`slug`),
    PRIMARY KEY (`attribute_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttributeValues` (
    `attribute_value_id` BIGINT NOT NULL AUTO_INCREMENT,
    `attribute_id` BIGINT NOT NULL,
    `value` VARCHAR(150) NOT NULL,

    UNIQUE INDEX `AttributeValues_attribute_id_value_key`(`attribute_id`, `value`),
    UNIQUE INDEX `AttributeValues_attribute_id_attribute_value_id_key`(`attribute_id`, `attribute_value_id`),
    PRIMARY KEY (`attribute_value_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CategoryAttributes` (
    `category_id` BIGINT NOT NULL,
    `attribute_id` BIGINT NOT NULL,
    `is_variant_attribute` BOOLEAN NOT NULL DEFAULT false,
    `is_filterable` BOOLEAN NOT NULL DEFAULT false,
    `is_required` BOOLEAN NOT NULL DEFAULT false,
    `display_order` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`category_id`, `attribute_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductVariantAttributeValues` (
    `variant_id` BIGINT NOT NULL,
    `attribute_id` BIGINT NOT NULL,
    `attribute_value_id` BIGINT NOT NULL,

    PRIMARY KEY (`variant_id`, `attribute_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductSpecifications` (
    `specification_id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `attribute_id` BIGINT NOT NULL,
    `value` VARCHAR(500) NOT NULL,
    `display_order` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `ProductSpecifications_product_id_attribute_id_key`(`product_id`, `attribute_id`),
    PRIMARY KEY (`specification_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductImages` (
    `image_id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `variant_id` BIGINT NULL,
    `image_url` VARCHAR(500) NOT NULL,
    `alt_text` VARCHAR(255) NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`image_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductModels3D` (
    `model_id` BIGINT NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT NOT NULL,
    `variant_id` BIGINT NULL,
    `model_url` VARCHAR(500) NOT NULL,
    `format` ENUM('GLB', 'GLTF') NOT NULL,
    `poster_image_url` VARCHAR(500) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`model_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Users` (
    `user_id` BIGINT NOT NULL AUTO_INCREMENT,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NULL,
    `phone` VARCHAR(30) NOT NULL,
    `password_hash` VARCHAR(255) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `email_verified_at` DATETIME(0) NULL,
    `phone_verified_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Users_email_key`(`email`),
    UNIQUE INDEX `Users_phone_key`(`phone`),
    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Roles` (
    `role_id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,

    UNIQUE INDEX `Roles_name_key`(`name`),
    PRIMARY KEY (`role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserRoles` (
    `user_id` BIGINT NOT NULL,
    `role_id` BIGINT NOT NULL,
    `assigned_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`user_id`, `role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Addresses` (
    `address_id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `label` VARCHAR(50) NULL,
    `recipient_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `region` VARCHAR(100) NULL,
    `city` VARCHAR(100) NOT NULL,
    `sub_city` VARCHAR(100) NULL,
    `woreda` VARCHAR(100) NULL,
    `specific_address` VARCHAR(255) NULL,
    `latitude` DECIMAL(10, 7) NULL,
    `longitude` DECIMAL(10, 7) NULL,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`address_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Carts` (
    `cart_id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NULL,
    `session_token_hash` VARCHAR(255) NULL,
    `status` ENUM('ACTIVE', 'CONVERTED', 'ABANDONED') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Carts_session_token_hash_key`(`session_token_hash`),
    PRIMARY KEY (`cart_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CartItems` (
    `cart_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `cart_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,
    `quantity` INTEGER NOT NULL,
    `added_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `CartItems_cart_id_variant_id_key`(`cart_id`, `variant_id`),
    PRIMARY KEY (`cart_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Wishlists` (
    `wishlist_id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`wishlist_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WishlistItems` (
    `wishlist_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `wishlist_id` BIGINT NOT NULL,
    `product_id` BIGINT NOT NULL,
    `added_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `WishlistItems_wishlist_id_product_id_key`(`wishlist_id`, `product_id`),
    PRIMARY KEY (`wishlist_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StoreLocations` (
    `location_id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `address` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`location_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Inventory` (
    `inventory_id` BIGINT NOT NULL AUTO_INCREMENT,
    `variant_id` BIGINT NOT NULL,
    `location_id` BIGINT NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 0,
    `reserved_quantity` INTEGER NOT NULL DEFAULT 0,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Inventory_variant_id_location_id_key`(`variant_id`, `location_id`),
    PRIMARY KEY (`inventory_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SerializedDevices` (
    `device_id` BIGINT NOT NULL AUTO_INCREMENT,
    `variant_id` BIGINT NOT NULL,
    `location_id` BIGINT NOT NULL,
    `imei1` VARCHAR(20) NOT NULL,
    `imei2` VARCHAR(20) NULL,
    `serial_number` VARCHAR(100) NULL,
    `status` ENUM('AVAILABLE', 'RESERVED', 'SOLD', 'DAMAGED', 'RETURNED', 'IN_TRANSIT') NOT NULL DEFAULT 'AVAILABLE',
    `received_at` DATETIME(0) NOT NULL,
    `sold_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `SerializedDevices_imei1_key`(`imei1`),
    UNIQUE INDEX `SerializedDevices_imei2_key`(`imei2`),
    UNIQUE INDEX `SerializedDevices_serial_number_key`(`serial_number`),
    UNIQUE INDEX `SerializedDevices_device_id_variant_id_key`(`device_id`, `variant_id`),
    PRIMARY KEY (`device_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryMovements` (
    `movement_id` BIGINT NOT NULL AUTO_INCREMENT,
    `variant_id` BIGINT NOT NULL,
    `device_id` BIGINT NULL,
    `from_location_id` BIGINT NULL,
    `to_location_id` BIGINT NULL,
    `transfer_id` BIGINT NULL,
    `order_id` BIGINT NULL,
    `reservation_id` BIGINT NULL,
    `movement_type` ENUM('STOCK_RECEIVED', 'ORDER_RESERVED', 'ORDER_RELEASED', 'ORDER_SOLD', 'RETURN_RECEIVED', 'STOCK_ADJUSTMENT', 'DAMAGED', 'TRANSFER_SENT', 'TRANSFER_RECEIVED') NOT NULL,
    `quantity` INTEGER NOT NULL,
    `reference_number` VARCHAR(100) NULL,
    `note` TEXT NULL,
    `performed_by` BIGINT NULL,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`movement_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransfers` (
    `transfer_id` BIGINT NOT NULL AUTO_INCREMENT,
    `transfer_number` VARCHAR(50) NOT NULL,
    `from_location_id` BIGINT NOT NULL,
    `to_location_id` BIGINT NOT NULL,
    `status` ENUM('REQUESTED', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
    `requested_by` BIGINT NOT NULL,
    `approved_by` BIGINT NULL,
    `dispatched_at` DATETIME(0) NULL,
    `received_at` DATETIME(0) NULL,
    `note` TEXT NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `StockTransfers_transfer_number_key`(`transfer_number`),
    PRIMARY KEY (`transfer_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransferItems` (
    `transfer_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `transfer_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,
    `quantity` INTEGER NOT NULL,
    `received_quantity` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `StockTransferItems_transfer_id_variant_id_key`(`transfer_id`, `variant_id`),
    UNIQUE INDEX `StockTransferItems_transfer_item_id_variant_id_key`(`transfer_item_id`, `variant_id`),
    PRIMARY KEY (`transfer_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransferDevices` (
    `transfer_item_id` BIGINT NOT NULL,
    `device_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,

    PRIMARY KEY (`transfer_item_id`, `device_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryReservations` (
    `reservation_id` BIGINT NOT NULL AUTO_INCREMENT,
    `reservation_number` VARCHAR(50) NOT NULL,
    `user_id` BIGINT NULL,
    `session_token_hash` VARCHAR(255) NULL,
    `order_id` BIGINT NULL,
    `location_id` BIGINT NOT NULL,
    `status` ENUM('ACTIVE', 'COMMITTED', 'EXPIRED', 'RELEASED', 'FULFILLED') NOT NULL DEFAULT 'ACTIVE',
    `expires_at` DATETIME(0) NULL,
    `reserved_at` DATETIME(0) NOT NULL,
    `released_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `InventoryReservations_reservation_number_key`(`reservation_number`),
    UNIQUE INDEX `InventoryReservations_order_id_key`(`order_id`),
    PRIMARY KEY (`reservation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryReservationItems` (
    `reservation_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `reservation_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,
    `quantity` INTEGER NOT NULL,
    `created_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `InventoryReservationItems_reservation_id_variant_id_key`(`reservation_id`, `variant_id`),
    UNIQUE INDEX `InventoryReservationItems_reservation_item_id_variant_id_key`(`reservation_item_id`, `variant_id`),
    PRIMARY KEY (`reservation_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryReservationDevices` (
    `reservation_item_id` BIGINT NOT NULL,
    `device_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,

    PRIMARY KEY (`reservation_item_id`, `device_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Orders` (
    `order_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_number` VARCHAR(50) NOT NULL,
    `user_id` BIGINT NULL,
    `order_status` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_PICKUP', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'PARTIALLY_RETURNED', 'RETURNED') NOT NULL DEFAULT 'PENDING',
    `payment_status` ENUM('PENDING', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `subtotal` DECIMAL(12, 2) NOT NULL,
    `discount_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `delivery_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `total_amount` DECIMAL(12, 2) NOT NULL,
    `customer_name` VARCHAR(150) NOT NULL,
    `customer_email` VARCHAR(150) NULL,
    `customer_phone` VARCHAR(30) NOT NULL,
    `customer_note` TEXT NULL,
    `payment_deadline` DATETIME(0) NULL,
    `cancelled_at` DATETIME(0) NULL,
    `cancellation_reason` VARCHAR(255) NULL,
    `cancelled_by` BIGINT NULL,
    `placed_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Orders_order_number_key`(`order_number`),
    PRIMARY KEY (`order_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderItems` (
    `order_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `variant_id` BIGINT NULL,
    `product_name` VARCHAR(200) NOT NULL,
    `variant_description` VARCHAR(500) NULL,
    `sku` VARCHAR(100) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unit_price` DECIMAL(12, 2) NOT NULL,
    `discount_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `line_total` DECIMAL(12, 2) NOT NULL,

    UNIQUE INDEX `OrderItems_order_item_id_variant_id_key`(`order_item_id`, `variant_id`),
    PRIMARY KEY (`order_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderAddresses` (
    `order_address_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `recipient_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `region` VARCHAR(100) NULL,
    `city` VARCHAR(100) NOT NULL,
    `sub_city` VARCHAR(100) NULL,
    `woreda` VARCHAR(100) NULL,
    `specific_address` VARCHAR(255) NULL,
    `latitude` DECIMAL(10, 7) NULL,
    `longitude` DECIMAL(10, 7) NULL,

    UNIQUE INDEX `OrderAddresses_order_id_key`(`order_id`),
    PRIMARY KEY (`order_address_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderFulfillments` (
    `fulfillment_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `location_id` BIGINT NOT NULL,
    `fulfillment_type` ENUM('DELIVERY', 'PICKUP') NOT NULL,
    `pickup_location_name` VARCHAR(150) NULL,
    `pickup_location_address` VARCHAR(255) NULL,
    `delivery_provider` VARCHAR(150) NULL,
    `tracking_number` VARCHAR(150) NULL,
    `shipped_at` DATETIME(0) NULL,
    `delivered_or_collected_at` DATETIME(0) NULL,

    UNIQUE INDEX `OrderFulfillments_order_id_key`(`order_id`),
    PRIMARY KEY (`fulfillment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderStatusHistory` (
    `history_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `old_status` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_PICKUP', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'PARTIALLY_RETURNED', 'RETURNED') NULL,
    `new_status` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'READY_FOR_PICKUP', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'PARTIALLY_RETURNED', 'RETURNED') NOT NULL,
    `changed_by` BIGINT NULL,
    `note` TEXT NULL,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`history_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payments` (
    `payment_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `payment_method` ENUM('CHAPA', 'CASH_ON_DELIVERY', 'CASH_AT_PICKUP') NOT NULL,
    `payment_provider` VARCHAR(100) NULL,
    `transaction_reference` VARCHAR(150) NULL,
    `provider_transaction_id` VARCHAR(150) NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` CHAR(3) NOT NULL,
    `payment_status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'PENDING',
    `refunded_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `paid_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Payments_transaction_reference_key`(`transaction_reference`),
    UNIQUE INDEX `Payments_provider_transaction_id_key`(`provider_transaction_id`),
    PRIMARY KEY (`payment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaymentEvents` (
    `event_id` BIGINT NOT NULL AUTO_INCREMENT,
    `payment_id` BIGINT NOT NULL,
    `provider_event_id` VARCHAR(150) NULL,
    `event_type` VARCHAR(100) NOT NULL,
    `payload` JSON NULL,
    `processing_status` VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    `received_at` DATETIME(0) NOT NULL,
    `processed_at` DATETIME(0) NULL,

    UNIQUE INDEX `PaymentEvents_provider_event_id_key`(`provider_event_id`),
    PRIMARY KEY (`event_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderItemDevices` (
    `order_item_device_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_item_id` BIGINT NOT NULL,
    `device_id` BIGINT NOT NULL,
    `variant_id` BIGINT NOT NULL,
    `assigned_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `OrderItemDevices_device_id_key`(`device_id`),
    UNIQUE INDEX `OrderItemDevices_order_item_id_order_item_device_id_key`(`order_item_id`, `order_item_device_id`),
    PRIMARY KEY (`order_item_device_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Reviews` (
    `review_id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `product_id` BIGINT NOT NULL,
    `order_item_id` BIGINT NOT NULL,
    `rating` INTEGER NOT NULL,
    `title` VARCHAR(200) NULL,
    `comment` TEXT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(0) NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Reviews_order_item_id_key`(`order_item_id`),
    PRIMARY KEY (`review_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Coupons` (
    `coupon_id` BIGINT NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `discount_type` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `discount_value` DECIMAL(12, 2) NOT NULL,
    `minimum_order_amount` DECIMAL(12, 2) NULL,
    `maximum_discount` DECIMAL(12, 2) NULL,
    `usage_limit` INTEGER NULL,
    `usage_limit_per_user` INTEGER NULL,
    `starts_at` DATETIME(0) NULL,
    `expires_at` DATETIME(0) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `Coupons_code_key`(`code`),
    PRIMARY KEY (`coupon_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CouponUsages` (
    `coupon_usage_id` BIGINT NOT NULL AUTO_INCREMENT,
    `coupon_id` BIGINT NOT NULL,
    `order_id` BIGINT NOT NULL,
    `user_id` BIGINT NULL,
    `discount_amount` DECIMAL(12, 2) NOT NULL,
    `used_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `CouponUsages_order_id_key`(`order_id`),
    PRIMARY KEY (`coupon_usage_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Promotions` (
    `promotion_id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `discount_type` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `discount_value` DECIMAL(12, 2) NOT NULL,
    `starts_at` DATETIME(0) NOT NULL,
    `expires_at` DATETIME(0) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`promotion_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PromotionProducts` (
    `promotion_id` BIGINT NOT NULL,
    `product_id` BIGINT NOT NULL,

    PRIMARY KEY (`promotion_id`, `product_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ReturnRequests` (
    `return_id` BIGINT NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT NOT NULL,
    `user_id` BIGINT NULL,
    `return_number` VARCHAR(50) NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `status` ENUM('REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'REFUNDED', 'CLOSED') NOT NULL DEFAULT 'REQUESTED',
    `requested_at` DATETIME(0) NOT NULL,
    `reviewed_at` DATETIME(0) NULL,
    `reviewed_by` BIGINT NULL,

    UNIQUE INDEX `ReturnRequests_return_number_key`(`return_number`),
    PRIMARY KEY (`return_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ReturnItems` (
    `return_item_id` BIGINT NOT NULL AUTO_INCREMENT,
    `return_id` BIGINT NOT NULL,
    `order_item_id` BIGINT NOT NULL,
    `order_item_device_id` BIGINT NULL,
    `quantity` INTEGER NOT NULL,
    `condition` VARCHAR(100) NULL,
    `refund_amount` DECIMAL(12, 2) NULL,
    `inspection_note` TEXT NULL,

    UNIQUE INDEX `ReturnItems_order_item_device_id_key`(`order_item_device_id`),
    UNIQUE INDEX `ReturnItems_order_item_id_order_item_device_id_key`(`order_item_id`, `order_item_device_id`),
    PRIMARY KEY (`return_item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Categories` ADD CONSTRAINT `Categories_parent_category_id_fkey` FOREIGN KEY (`parent_category_id`) REFERENCES `Categories`(`category_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Products` ADD CONSTRAINT `Products_brand_id_fkey` FOREIGN KEY (`brand_id`) REFERENCES `Brands`(`brand_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductCategories` ADD CONSTRAINT `ProductCategories_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductCategories` ADD CONSTRAINT `ProductCategories_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `Categories`(`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductVariants` ADD CONSTRAINT `ProductVariants_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttributeValues` ADD CONSTRAINT `AttributeValues_attribute_id_fkey` FOREIGN KEY (`attribute_id`) REFERENCES `Attributes`(`attribute_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CategoryAttributes` ADD CONSTRAINT `CategoryAttributes_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `Categories`(`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CategoryAttributes` ADD CONSTRAINT `CategoryAttributes_attribute_id_fkey` FOREIGN KEY (`attribute_id`) REFERENCES `Attributes`(`attribute_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductVariantAttributeValues` ADD CONSTRAINT `ProductVariantAttributeValues_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductVariantAttributeValues` ADD CONSTRAINT `ProductVariantAttributeValues_attribute_id_attribute_value__fkey` FOREIGN KEY (`attribute_id`, `attribute_value_id`) REFERENCES `AttributeValues`(`attribute_id`, `attribute_value_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductSpecifications` ADD CONSTRAINT `ProductSpecifications_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductSpecifications` ADD CONSTRAINT `ProductSpecifications_attribute_id_fkey` FOREIGN KEY (`attribute_id`) REFERENCES `Attributes`(`attribute_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductImages` ADD CONSTRAINT `ProductImages_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductImages` ADD CONSTRAINT `ProductImages_product_id_variant_id_fkey` FOREIGN KEY (`product_id`, `variant_id`) REFERENCES `ProductVariants`(`product_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductModels3D` ADD CONSTRAINT `ProductModels3D_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductModels3D` ADD CONSTRAINT `ProductModels3D_product_id_variant_id_fkey` FOREIGN KEY (`product_id`, `variant_id`) REFERENCES `ProductVariants`(`product_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserRoles` ADD CONSTRAINT `UserRoles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserRoles` ADD CONSTRAINT `UserRoles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `Roles`(`role_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Addresses` ADD CONSTRAINT `Addresses_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Carts` ADD CONSTRAINT `Carts_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CartItems` ADD CONSTRAINT `CartItems_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `Carts`(`cart_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CartItems` ADD CONSTRAINT `CartItems_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Wishlists` ADD CONSTRAINT `Wishlists_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WishlistItems` ADD CONSTRAINT `WishlistItems_wishlist_id_fkey` FOREIGN KEY (`wishlist_id`) REFERENCES `Wishlists`(`wishlist_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WishlistItems` ADD CONSTRAINT `WishlistItems_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Inventory` ADD CONSTRAINT `Inventory_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Inventory` ADD CONSTRAINT `Inventory_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SerializedDevices` ADD CONSTRAINT `SerializedDevices_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SerializedDevices` ADD CONSTRAINT `SerializedDevices_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_reservation_id_fkey` FOREIGN KEY (`reservation_id`) REFERENCES `InventoryReservations`(`reservation_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_device_id_variant_id_fkey` FOREIGN KEY (`device_id`, `variant_id`) REFERENCES `SerializedDevices`(`device_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_from_location_id_fkey` FOREIGN KEY (`from_location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_to_location_id_fkey` FOREIGN KEY (`to_location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_transfer_id_fkey` FOREIGN KEY (`transfer_id`) REFERENCES `StockTransfers`(`transfer_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovements` ADD CONSTRAINT `InventoryMovements_performed_by_fkey` FOREIGN KEY (`performed_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransfers` ADD CONSTRAINT `StockTransfers_from_location_id_fkey` FOREIGN KEY (`from_location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransfers` ADD CONSTRAINT `StockTransfers_to_location_id_fkey` FOREIGN KEY (`to_location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransfers` ADD CONSTRAINT `StockTransfers_requested_by_fkey` FOREIGN KEY (`requested_by`) REFERENCES `Users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransfers` ADD CONSTRAINT `StockTransfers_approved_by_fkey` FOREIGN KEY (`approved_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferItems` ADD CONSTRAINT `StockTransferItems_transfer_id_fkey` FOREIGN KEY (`transfer_id`) REFERENCES `StockTransfers`(`transfer_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferItems` ADD CONSTRAINT `StockTransferItems_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferDevices` ADD CONSTRAINT `StockTransferDevices_transfer_item_id_variant_id_fkey` FOREIGN KEY (`transfer_item_id`, `variant_id`) REFERENCES `StockTransferItems`(`transfer_item_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferDevices` ADD CONSTRAINT `StockTransferDevices_device_id_variant_id_fkey` FOREIGN KEY (`device_id`, `variant_id`) REFERENCES `SerializedDevices`(`device_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservations` ADD CONSTRAINT `InventoryReservations_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservations` ADD CONSTRAINT `InventoryReservations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservations` ADD CONSTRAINT `InventoryReservations_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservationItems` ADD CONSTRAINT `InventoryReservationItems_reservation_id_fkey` FOREIGN KEY (`reservation_id`) REFERENCES `InventoryReservations`(`reservation_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservationItems` ADD CONSTRAINT `InventoryReservationItems_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservationDevices` ADD CONSTRAINT `InventoryReservationDevices_reservation_item_id_variant_id_fkey` FOREIGN KEY (`reservation_item_id`, `variant_id`) REFERENCES `InventoryReservationItems`(`reservation_item_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryReservationDevices` ADD CONSTRAINT `InventoryReservationDevices_device_id_variant_id_fkey` FOREIGN KEY (`device_id`, `variant_id`) REFERENCES `SerializedDevices`(`device_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Orders` ADD CONSTRAINT `Orders_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Orders` ADD CONSTRAINT `Orders_cancelled_by_fkey` FOREIGN KEY (`cancelled_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItems` ADD CONSTRAINT `OrderItems_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItems` ADD CONSTRAINT `OrderItems_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `ProductVariants`(`variant_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderAddresses` ADD CONSTRAINT `OrderAddresses_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderFulfillments` ADD CONSTRAINT `OrderFulfillments_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderFulfillments` ADD CONSTRAINT `OrderFulfillments_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `StoreLocations`(`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderStatusHistory` ADD CONSTRAINT `OrderStatusHistory_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderStatusHistory` ADD CONSTRAINT `OrderStatusHistory_changed_by_fkey` FOREIGN KEY (`changed_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payments` ADD CONSTRAINT `Payments_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentEvents` ADD CONSTRAINT `PaymentEvents_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `Payments`(`payment_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItemDevices` ADD CONSTRAINT `OrderItemDevices_order_item_id_variant_id_fkey` FOREIGN KEY (`order_item_id`, `variant_id`) REFERENCES `OrderItems`(`order_item_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItemDevices` ADD CONSTRAINT `OrderItemDevices_device_id_variant_id_fkey` FOREIGN KEY (`device_id`, `variant_id`) REFERENCES `SerializedDevices`(`device_id`, `variant_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reviews` ADD CONSTRAINT `Reviews_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reviews` ADD CONSTRAINT `Reviews_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reviews` ADD CONSTRAINT `Reviews_order_item_id_fkey` FOREIGN KEY (`order_item_id`) REFERENCES `OrderItems`(`order_item_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponUsages` ADD CONSTRAINT `CouponUsages_coupon_id_fkey` FOREIGN KEY (`coupon_id`) REFERENCES `Coupons`(`coupon_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponUsages` ADD CONSTRAINT `CouponUsages_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CouponUsages` ADD CONSTRAINT `CouponUsages_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionProducts` ADD CONSTRAINT `PromotionProducts_promotion_id_fkey` FOREIGN KEY (`promotion_id`) REFERENCES `Promotions`(`promotion_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromotionProducts` ADD CONSTRAINT `PromotionProducts_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `Products`(`product_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnRequests` ADD CONSTRAINT `ReturnRequests_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `Orders`(`order_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnRequests` ADD CONSTRAINT `ReturnRequests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnRequests` ADD CONSTRAINT `ReturnRequests_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `Users`(`user_id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnItems` ADD CONSTRAINT `ReturnItems_return_id_fkey` FOREIGN KEY (`return_id`) REFERENCES `ReturnRequests`(`return_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnItems` ADD CONSTRAINT `ReturnItems_order_item_id_fkey` FOREIGN KEY (`order_item_id`) REFERENCES `OrderItems`(`order_item_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReturnItems` ADD CONSTRAINT `ReturnItems_order_item_id_order_item_device_id_fkey` FOREIGN KEY (`order_item_id`, `order_item_device_id`) REFERENCES `OrderItemDevices`(`order_item_id`, `order_item_device_id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- ============================================
-- ADDITIONAL DATABASE CHECK CONSTRAINTS
-- MySQL 8.4
-- ============================================

-- Product pricing
ALTER TABLE `ProductVariants`
ADD CONSTRAINT `chk_product_variants_price`
CHECK (`price` > 0 AND (`compare_at_price` IS NULL OR `compare_at_price` > `price`));

-- Cart ownership: either a registered user or a guest session
ALTER TABLE `Carts`
ADD CONSTRAINT `chk_carts_owner`
CHECK (
    (`user_id` IS NOT NULL AND `session_token_hash` IS NULL)
    OR
    (`user_id` IS NULL AND `session_token_hash` IS NOT NULL)
);

-- Cart item quantity
ALTER TABLE `CartItems`
ADD CONSTRAINT `chk_cart_items_quantity`
CHECK (`quantity` > 0);

-- Inventory quantities
ALTER TABLE `Inventory`
ADD CONSTRAINT `chk_inventory_quantities`
CHECK (
    `quantity` >= 0
    AND `reserved_quantity` >= 0
    AND `reserved_quantity` <= `quantity`
);

-- Inventory movement quantity
ALTER TABLE `InventoryMovements`
ADD CONSTRAINT `chk_inventory_movements_quantity`
CHECK (`quantity` > 0);

-- Stock transfer branches must be different
ALTER TABLE `StockTransfers`
ADD CONSTRAINT `chk_stock_transfers_different_locations`
CHECK (`from_location_id` <> `to_location_id`);

-- Stock transfer item quantities
ALTER TABLE `StockTransferItems`
ADD CONSTRAINT `chk_stock_transfer_item_quantities`
CHECK (
    `quantity` > 0
    AND `received_quantity` >= 0
    AND `received_quantity` <= `quantity`
);

-- Reservation item quantity
ALTER TABLE `InventoryReservationItems`
ADD CONSTRAINT `chk_reservation_item_quantity`
CHECK (`quantity` > 0);

-- Order amounts
ALTER TABLE `Orders`
ADD CONSTRAINT `chk_orders_amounts`
CHECK (
    `subtotal` >= 0
    AND `discount_amount` >= 0
    AND `discount_amount` <= `subtotal`
    AND `delivery_fee` >= 0
    AND `total_amount` >= 0
);

-- Order item quantities and prices
ALTER TABLE `OrderItems`
ADD CONSTRAINT `chk_order_item_amounts`
CHECK (
    `quantity` > 0
    AND `unit_price` >= 0
    AND `discount_amount` >= 0
    AND `discount_amount` <= (`unit_price` * `quantity`)
    AND `line_total` >= 0
);

-- Payment amounts
ALTER TABLE `Payments`
ADD CONSTRAINT `chk_payment_amounts`
CHECK (
    `amount` > 0
    AND `refunded_amount` >= 0
    AND `refunded_amount` <= `amount`
);

-- Review rating must be between 1 and 5
ALTER TABLE `Reviews`
ADD CONSTRAINT `chk_reviews_rating`
CHECK (`rating` BETWEEN 1 AND 5);

-- Coupon discount values and usage limits
ALTER TABLE `Coupons`
ADD CONSTRAINT `chk_coupons_discount`
CHECK (
    `discount_value` > 0
    AND (
        `discount_type` <> 'PERCENTAGE'
        OR `discount_value` <= 100
    )
    AND (`minimum_order_amount` IS NULL OR `minimum_order_amount` >= 0)
    AND (`maximum_discount` IS NULL OR `maximum_discount` >= 0)
    AND (`usage_limit` IS NULL OR `usage_limit` > 0)
    AND (`usage_limit_per_user` IS NULL OR `usage_limit_per_user` > 0)
);

-- Promotion discount values
ALTER TABLE `Promotions`
ADD CONSTRAINT `chk_promotions_discount`
CHECK (
    `discount_value` > 0
    AND (
        `discount_type` <> 'PERCENTAGE'
        OR `discount_value` <= 100
    )
    AND `expires_at` > `starts_at`
);

-- Coupon usage discount
ALTER TABLE `CouponUsages`
ADD CONSTRAINT `chk_coupon_usage_discount`
CHECK (`discount_amount` >= 0);

-- Return item quantities and refund amounts
ALTER TABLE `ReturnItems`
ADD CONSTRAINT `chk_return_item_amounts`
CHECK (
    `quantity` > 0
    AND (`refund_amount` IS NULL OR `refund_amount` >= 0)
);

-- Address coordinate ranges
ALTER TABLE `Addresses`
ADD CONSTRAINT `chk_addresses_coordinates`
CHECK (
    (`latitude` IS NULL OR `latitude` BETWEEN -90 AND 90)
    AND
    (`longitude` IS NULL OR `longitude` BETWEEN -180 AND 180)
);

-- Order address coordinate ranges
ALTER TABLE `OrderAddresses`
ADD CONSTRAINT `chk_order_addresses_coordinates`
CHECK (
    (`latitude` IS NULL OR `latitude` BETWEEN -90 AND 90)
    AND
    (`longitude` IS NULL OR `longitude` BETWEEN -180 AND 180)
);

