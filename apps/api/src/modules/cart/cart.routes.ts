import { Router } from "express";
import { pool } from "../../config/database";
import {
  authenticateToken,
  authorizeSelf,
  AuthRequest,
} from "../../middleware/auth.middleware";

const router = Router();

// All cart routes require authentication
router.use(authenticateToken);

// GET cart (only own cart)
router.get("/:userId", authorizeSelf, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT ci.id, ci.quantity, p.id AS product_id,
              p.name, p.price, p.slug,
              (p.price * ci.quantity) AS subtotal
       FROM carts c
       JOIN cart_items ci ON c.id = ci.cart_id
       JOIN products p ON ci.product_id = p.id
       WHERE c.user_id = $1`,
      [userId]
    );

    res.json({ success: true, cart: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
    });
  }
});

// ADD item (only own cart)
router.post("/:userId/items", authorizeSelf, async (req, res) => {
  try {
    const { userId } = req.params;
    const { productId, quantity = 1 } = req.body;

    if (
      !productId ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and quantity are required",
      });
    }

    const product = await pool.query(
      `SELECT id FROM products
       WHERE id = $1 AND status = 'active'`,
      [productId]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable",
      });
    }

    let cart = await pool.query(
      "SELECT id FROM carts WHERE user_id = $1",
      [userId]
    );

    if (cart.rows.length === 0) {
      cart = await pool.query(
        "INSERT INTO carts (user_id) VALUES ($1) RETURNING id",
        [userId]
      );
    }

    const cartId = cart.rows[0].id;

    const result = await pool.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity
       RETURNING *`,
      [cartId, productId, quantity]
    );

    res.status(201).json({
      success: true,
      message: "Product added to cart",
      item: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to add item",
    });
  }
});

// UPDATE quantity - verify item belongs to authenticated user
router.put("/items/:itemId", async (req: AuthRequest, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;
    const userId = req.user!.userId;

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    const result = await pool.query(
      `UPDATE cart_items ci
       SET quantity = $1
       FROM carts c
       WHERE ci.id = $2
         AND ci.cart_id = c.id
         AND c.user_id = $3
       RETURNING ci.*`,
      [quantity, itemId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    res.json({
      success: true,
      message: "Cart item updated",
      item: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to update cart",
    });
  }
});

// DELETE item - verify ownership
router.delete("/items/:itemId", async (req: AuthRequest, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user!.userId;

    const result = await pool.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.id = $1
         AND ci.cart_id = c.id
         AND c.user_id = $2
       RETURNING ci.id`,
      [itemId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    res.json({
      success: true,
      message: "Item removed from cart",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to remove item",
    });
  }
});

// CLEAR authenticated user's cart
router.delete("/:userId", authorizeSelf, async (req, res) => {
  try {
    const { userId } = req.params;

    await pool.query(
      `DELETE FROM cart_items
       WHERE cart_id = (
         SELECT id FROM carts WHERE user_id = $1
       )`,
      [userId]
    );

    res.json({
      success: true,
      message: "Cart cleared",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to clear cart",
    });
  }
});

export default router;