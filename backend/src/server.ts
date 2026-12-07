
import express from "express";
import cors from "cors";
import helmet from "helmet";

import healthRoutes from "./routes/health.routes.js";
import errorMiddleware from "./middleware/error.middleware.js";
import notFoundMiddleware from "./middleware/not-found.middleware.js";
import { env } from "./config/env.js";
import productRoutes from "./routes/products.routes.js";
import catalogRoutes from "./routes/catalog.routes.js";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import accountRoutes from "./routes/account.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import checkoutRoutes from "./routes/checkout.routes.js";
import paymentRoutes from "./routes/payments.routes.js";
import orderRoutes from "./routes/orders.routes.js";
import storefrontRoutes from "./routes/storefront.routes.js";
import reviewRoutes from "./routes/reviews.routes.js";
import wishlistRoutes from "./routes/wishlist.routes.js";
import promotionsRoutes from "./routes/coupons.routes.js";
import returnsRoutes from "./routes/returns.routes.js";
import adminProductRoutes from "./routes/admin-product.routes.js";
import adminAttributeRoutes from "./routes/admin-attributes.routes.js";
import adminCatalogRoutes from "./routes/admin-catalog.routes.js";
import adminLocationRoutes from "./routes/admin-locations.routes.js";
import adminInventoryRoutes from "./routes/admin-inventory.routes.js";
import adminCustomerRoutes from "./routes/admin-customers.routes.js";
import adminOrderRoutes from "./routes/admin-orders.routes.js";
import adminReviewRoutes from "./routes/admin-reviews.routes.js";
import adminPromotionsRoutes from "./routes/admin-promotions.routes.js";
import adminTransferRoutes from "./routes/admin-transfers.routes.js";
import adminReturnRoutes from "./routes/admin-returns.routes.js";
import adminStorefrontRoutes from "./routes/admin-storefront.routes.js";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: env.FRONTEND_URL,
        credentials: true,
    })
);

// Parse JSON requests and retain raw body for webhook signature verification.
app.use(
    express.json({
        verify: (req, _res, buf) => {
            (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
        },
    })
);
app.use(cookieParser());

// API routes
app.use("/api/health", healthRoutes);

app.get("/api/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Mobile Store API is running!",
        timestamp: new Date().toISOString(),
    });
});

app.use("/api/products", productRoutes);
app.use("/api", catalogRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/storefront", storefrontRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/promotions", promotionsRoutes);
app.use("/api/returns", returnsRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin/attributes", adminAttributeRoutes);
app.use("/api/admin/locations", adminLocationRoutes);
app.use("/api/admin/inventory", adminInventoryRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/reviews", adminReviewRoutes);
app.use("/api/admin/promotions", adminPromotionsRoutes);
app.use("/api/admin/transfers", adminTransferRoutes);
app.use("/api/admin/returns", adminReturnRoutes);
app.use("/api/admin/storefront", adminStorefrontRoutes);
app.use("/api/admin", adminCatalogRoutes);
app.use(notFoundMiddleware);

// Centralized error handling
app.use(errorMiddleware);

// Start server
app.listen(env.PORT, () => {
    console.log(
        `Mobile Store API running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`
    );
});
