import { Router } from "express";
import { pool } from "../../config/database";
import {
  authenticateToken,
  authorizeRoles,
  AuthRequest,
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("admin"));

// ADMIN DASHBOARD OVERVIEW
router.get("/dashboard", async (req, res) => {
  try {
    const [
      users,
      sellers,
      products,
      orders,
      revenue,
      pendingSellers,
      recentOrders,
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM users"),
      pool.query("SELECT COUNT(*) FROM sellers"),
      pool.query("SELECT COUNT(*) FROM products"),
      pool.query("SELECT COUNT(*) FROM orders"),
      pool.query(
        `SELECT COALESCE(SUM(total_amount), 0) AS total_revenue
         FROM orders
         WHERE status NOT IN ('cancelled', 'refunded')`
      ),
      pool.query(
        "SELECT COUNT(*) FROM sellers WHERE status = 'pending'"
      ),
      pool.query(
        `SELECT o.id, o.order_number, o.status, o.total_amount,
                o.created_at, u.full_name, u.email
         FROM orders o
         LEFT JOIN users u ON u.id = o.user_id
         ORDER BY o.created_at DESC
         LIMIT 5`
      ),
    ]);

    const orderStats = await pool.query(
      `SELECT status, COUNT(*) AS count
       FROM orders
       GROUP BY status`
    );

    const monthlySales = await pool.query(
      `SELECT
  TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
  SUM(total_amount) AS revenue,
  COUNT(*) AS orders
FROM orders
WHERE created_at >= NOW() - INTERVAL '6 months'
  AND status NOT IN ('cancelled', 'refunded')
GROUP BY DATE_TRUNC('month', created_at)
ORDER BY DATE_TRUNC('month', created_at)`
    );

    return res.json({
      success: true,
      stats: {
        total_users: Number(users.rows[0].count),
        total_sellers: Number(sellers.rows[0].count),
        total_products: Number(products.rows[0].count),
        total_orders: Number(orders.rows[0].count),
        total_revenue: Number(revenue.rows[0].total_revenue),
        pending_seller_applications: Number(
          pendingSellers.rows[0].count
        ),
      },
      order_stats: orderStats.rows,
      monthly_sales: monthlySales.rows,
      recent_orders: recentOrders.rows,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch admin dashboard",
    });
  }
});

// GET ALL USERS
router.get("/users", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "").trim();

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.role,
         u.created_at,
         CASE WHEN s.id IS NOT NULL THEN true ELSE false END AS is_seller,
         s.store_name,
         s.status AS seller_status
       FROM users u
       LEFT JOIN sellers s ON s.user_id = u.id
       WHERE
         ($1 = '' OR
          u.full_name ILIKE '%' || $1 || '%' OR
          u.email ILIKE '%' || $1 || '%')
         AND ($2 = '' OR u.role = $2)
       ORDER BY u.created_at DESC`,
      [search, role]
    );

    return res.json({
      success: true,
      users: result.rows,
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
});

// UPDATE USER ROLE
router.patch("/users/:userId/role", async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!["customer", "seller", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (userId === req.user!.userId) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own admin role",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET role = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, full_name, email, role, created_at`,
      [role, userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      message: "User role updated successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update user role error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update user role",
    });
  }
});

// GET SELLER APPLICATIONS
router.get("/sellers", async (req, res) => {
  try {
    const status = String(req.query.status || "");
    const search = String(req.query.search || "").trim();

    const result = await pool.query(
      `SELECT
         s.id,
         s.user_id,
         s.store_name,
         s.store_description,
         s.status,
         s.created_at,
         u.full_name,
         u.email
       FROM sellers s
       JOIN users u ON u.id = s.user_id
       WHERE ($1 = '' OR s.status = $1)
         AND ($2 = '' OR
              s.store_name ILIKE '%' || $2 || '%' OR
              u.full_name ILIKE '%' || $2 || '%' OR
              u.email ILIKE '%' || $2 || '%')
       ORDER BY s.created_at DESC`,
      [status, search]
    );

    return res.json({
      success: true,
      sellers: result.rows,
    });
  } catch (error) {
    console.error("Admin sellers error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch sellers",
    });
  }
});

// APPROVE / REJECT SELLER
router.patch("/sellers/:sellerId/status", async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid seller status",
      });
    }

    const result = await pool.query(
      `UPDATE sellers
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, sellerId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Seller not found",
      });
    }

    return res.json({
      success: true,
      message: `Seller application ${status}`,
      seller: result.rows[0],
    });
  } catch (error) {
    console.error("Seller status update error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update seller status",
    });
  }
});

// GET ALL PRODUCTS
router.get("/products", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "");

    const result = await pool.query(
      `SELECT
         p.*,
         c.name AS category_name,
         s.store_name AS seller_name,
         u.full_name AS seller_full_name,
         i.quantity,
         i.reserved_quantity
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN sellers s ON s.id = p.seller_id
       LEFT JOIN users u ON u.id = s.user_id
       LEFT JOIN inventory i ON i.product_id = p.id
       WHERE ($1 = '' OR
              p.name ILIKE '%' || $1 || '%' OR
              p.sku ILIKE '%' || $1 || '%')
         AND ($2 = '' OR p.status = $2)
       ORDER BY p.created_at DESC`,
      [search, status]
    );

    return res.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Admin products error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
});

// UPDATE PRODUCT STATUS / MODERATION
router.patch("/products/:productId/status", async (req, res) => {
  try {
    const { productId } = req.params;
    const { status } = req.body;

    if (!["active", "draft", "archived", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product status",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, productId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.json({
      success: true,
      message: "Product status updated",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Product status update error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update product status",
    });
  }
});

// GET ALL ORDERS
router.get("/orders", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "");

    const result = await pool.query(
      `SELECT
         o.id,
         o.order_number,
         o.user_id,
         o.status,
         o.total_amount,
         o.created_at,
         u.full_name AS customer_name,
         u.email AS customer_email,
         COUNT(oi.id)::int AS item_count
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE ($1 = '' OR o.status = $1)
         AND ($2 = '' OR
              o.order_number ILIKE '%' || $2 || '%' OR
              u.full_name ILIKE '%' || $2 || '%' OR
              u.email ILIKE '%' || $2 || '%')
       GROUP BY o.id, u.full_name, u.email
       ORDER BY o.created_at DESC`,
      [status, search]
    );

    return res.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Admin orders error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// UPDATE ORDER STATUS
router.patch("/orders/:orderId/status", async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const result = await pool.query(
      `UPDATE orders
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, orderId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.json({
      success: true,
      message: "Order status updated successfully",
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Order status update error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
});

export default router;
