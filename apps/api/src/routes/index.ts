import { Router } from "express";
import productRoutes from "../modules/products/products.routes";
import cartRoutes from "../modules/cart/cart.routes";
import orderRoutes from "../modules/orders/orders.routes";
import authRoutes from "../modules/auth/auth.routes";
import userRoutes from "../modules/users/users.routes";
import sellerRoutes from "../modules/sellers/sellers.routes";
import adminRoutes from "../modules/admin/admin.routes";

const router = Router();

router.use("/products", productRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/sellers", sellerRoutes);
router.use("/admin", adminRoutes);

export default router;
