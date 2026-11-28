import { Router } from "express";
import { pool } from "../../config/database";

const router = Router();

// Get cart
router.get("/:userId", async (req, res) => {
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

    res.json({
      success: true,
      cart: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch cart" });
  }
});

// Add item to cart
router.post("/:userId/items", async (req, res) => {
  try {
    const { userId } = req.params;
    const { productId, quantity = 1 } = req.body;

    if (!productId || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and quantity are required",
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
    res.status(500).json({ success: false, message: "Failed to add item" });
  }
});

// Update cart item quantity
router.put("/items/:itemId", async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be greater than zero",
      });
    }

    const result = await pool.query(
      "UPDATE cart_items SET quantity = $1 WHERE id = $2 RETURNING *",
      [quantity, itemId]
    );

    res.json({ success: true, item: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to update cart" });
  }
});

// Remove item
router.delete("/items/:itemId", async (req, res) => {
  try {
    const { itemId } = req.params;

    await pool.query("DELETE FROM cart_items WHERE id = $1", [itemId]);

    res.json({ success: true, message: "Item removed from cart" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to remove item" });
  }
});

export default router;