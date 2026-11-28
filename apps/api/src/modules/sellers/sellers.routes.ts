
import { Router } from "express";
import { pool } from "../../config/database";
import {
  authenticateToken,
  authorizeRoles,
  AuthRequest,
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// Apply to become a seller
router.post("/apply", async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.userId;
    const { store_name, store_description } = req.body;

    if (!store_name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Store name is required",
      });
    }

    const existing = await pool.query(
      "SELECT id FROM sellers WHERE user_id = $1",
      [userId]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Seller application already exists",
      });
    }

    const result = await pool.query(
      `INSERT INTO sellers (user_id, store_name, store_description, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [userId, store_name.trim(), store_description || null]
    );

    return res.status(201).json({
      success: true,
      message: "Seller application submitted",
      seller: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Seller application failed",
    });
  }
});

// Get own seller profile
router.get("/me", async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM sellers WHERE user_id = $1",
      [req.user!.userId]
    );

    return res.json({
      success: true,
      seller: result.rows[0] || null,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch seller profile",
    });
  }
});

// Admin: view seller applications
router.get("/applications", authorizeRoles("admin"), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.full_name, u.email
       FROM sellers s
       JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC`
    );

    return res.json({ success: true, sellers: result.rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch applications",
    });
  }
});

// Admin: approve/reject seller
router.patch(
  "/:sellerId/status",
  authorizeRoles("admin"),
  async (req, res) => {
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

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Seller not found",
        });
      }

      return res.json({
        success: true,
        message: `Seller ${status}`,
        seller: result.rows[0],
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        success: false,
        message: "Failed to update seller status",
      });
    }
  }
);

// Helper: get approved seller for logged-in user
async function getApprovedSeller(userId: string) {
  const result = await pool.query(
    "SELECT id, status FROM sellers WHERE user_id = $1",
    [userId]
  );

  if (!result.rows.length) return null;
  if (result.rows[0].status !== "approved") return null;

  return result.rows[0];
}

// Get seller's own products
router.get("/products", async (req: AuthRequest, res) => {
  try {
    const seller = await pool.query(
      "SELECT id FROM sellers WHERE user_id = $1",
      [req.user!.userId]
    );

    if (!seller.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Seller profile not found",
      });
    }

    const result = await pool.query(
      `SELECT p.*, c.name AS category_name,
              i.quantity, i.reserved_quantity
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.seller_id = $1
       ORDER BY p.created_at DESC`,
      [seller.rows[0].id]
    );

    return res.json({ success: true, products: result.rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch seller products",
    });
  }
});

// Create product
router.post("/products", async (req: AuthRequest, res) => {
  const client = await pool.connect();

  try {
    const seller = await getApprovedSeller(req.user!.userId);

    if (!seller) {
      return res.status(403).json({
        success: false,
        message: "Only approved sellers can create products",
      });
    }

    const {
      category_id,
      name,
      description,
      price,
      compare_at_price,
      sku,
      quantity,
    } = req.body;

    if (!category_id || !name?.trim() || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "Category, product name and price are required",
      });
    }

    if (Number(price) < 0 || !Number.isFinite(Number(price))) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number",
      });
    }

    if (quantity !== undefined && (!Number.isInteger(Number(quantity)) || Number(quantity) < 0)) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-negative integer",
      });
    }

    const slugBase = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const slug = `${slugBase}-${Date.now()}`;

    await client.query("BEGIN");

    const productResult = await client.query(
      `INSERT INTO products
       (seller_id, category_id, name, slug, description, price, compare_at_price, sku, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
       RETURNING *`,
      [
        seller.id,
        category_id,
        name.trim(),
        slug,
        description || null,
        price,
        compare_at_price || null,
        sku || null,
      ]
    );

    const product = productResult.rows[0];

    await client.query(
      `INSERT INTO inventory (product_id, quantity)
       VALUES ($1, $2)`,
      [product.id, quantity ?? 0]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error(error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "SKU already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product",
    });
  } finally {
    client.release();
  }
});

// Update own product
router.patch("/products/:productId", async (req: AuthRequest, res) => {
  try {
    const seller = await pool.query(
      "SELECT id FROM sellers WHERE user_id = $1",
      [req.user!.userId]
    );

    if (!seller.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Seller profile not found",
      });
    }

    const { productId } = req.params;
    const {
      name,
      description,
      category_id,
      price,
      compare_at_price,
      sku,
      status,
    } = req.body;

    const result = await pool.query(
      `UPDATE products
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           category_id = COALESCE($3, category_id),
           price = COALESCE($4, price),
           compare_at_price = COALESCE($5, compare_at_price),
           sku = COALESCE($6, sku),
           status = COALESCE($7, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8 AND seller_id = $9
       RETURNING *`,
      [
        name,
        description,
        category_id,
        price,
        compare_at_price,
        sku,
        status,
        productId,
        seller.rows[0].id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own it",
      });
    }

    return res.json({
      success: true,
      message: "Product updated successfully",
      product: result.rows[0],
    });
  } catch (error: any) {
    console.error(error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "SKU already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product",
    });
  }
});

// Update product inventory
router.patch("/products/:productId/inventory", async (req: AuthRequest, res) => {
  try {
    const seller = await pool.query(
      "SELECT id FROM sellers WHERE user_id = $1",
      [req.user!.userId]
    );

    if (!seller.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Seller profile not found",
      });
    }

    const { productId } = req.params;
    const { quantity } = req.body;

    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-negative integer",
      });
    }

    const result = await pool.query(
      `UPDATE inventory i
       SET quantity = $1, updated_at = CURRENT_TIMESTAMP
       FROM products p
       WHERE i.product_id = p.id
         AND p.id = $2
         AND p.seller_id = $3
       RETURNING i.*`,
      [quantity, productId, seller.rows[0].id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product/inventory not found or you do not own it",
      });
    }

    return res.json({
      success: true,
      message: "Inventory updated successfully",
      inventory: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update inventory",
    });
  }
});

// Delete own product
router.delete("/products/:productId", async (req: AuthRequest, res) => {
  try {
    const seller = await pool.query(
      "SELECT id FROM sellers WHERE user_id = $1",
      [req.user!.userId]
    );

    if (!seller.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Seller profile not found",
      });
    }

    const { productId } = req.params;

    const orderCheck = await pool.query(
      "SELECT id FROM order_items WHERE product_id = $1 LIMIT 1",
      [productId]
    );

    if (orderCheck.rows.length) {
      return res.status(409).json({
        success: false,
        message: "Product cannot be deleted because it has order history",
      });
    }

    const result = await pool.query(
      `DELETE FROM products
       WHERE id = $1 AND seller_id = $2
       RETURNING id`,
      [productId, seller.rows[0].id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found or you do not own it",
      });
    }

    return res.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete product",
    });
  }
});

export default router;
