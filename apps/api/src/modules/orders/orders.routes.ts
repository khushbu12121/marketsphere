import { Router } from "express";
import { pool } from "../../config/database";

const router = Router();

// CHECKOUT: Create order from cart
router.post("/checkout/:userId", async (req, res) => {
  const client = await pool.connect();

  try {
    const { userId } = req.params;

    await client.query("BEGIN");

    // Get cart items
    const cartResult = await client.query(
      `SELECT
          ci.product_id,
          ci.quantity,
          p.name,
          p.price,
          p.seller_id,
          i.quantity AS stock
       FROM cart_items ci
       JOIN carts c ON ci.cart_id = c.id
       JOIN products p ON ci.product_id = p.id
       JOIN inventory i ON i.product_id = p.id
       WHERE c.user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (cartResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    // Validate stock
    for (const item of cartResult.rows) {
      if (item.stock < item.quantity) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.name}`,
        });
      }
    }

    // Calculate total
    const totalAmount = cartResult.rows.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );

    // Create order
    const orderNumber = `MS-${Date.now()}`;

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, order_number, status, total_amount)
       VALUES ($1, $2, 'pending', $3)
       RETURNING *`,
      [userId, orderNumber, totalAmount]
    );

    const order = orderResult.rows[0];

    // Create order items and update inventory
    for (const item of cartResult.rows) {
      const subtotal = Number(item.price) * item.quantity;

      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, seller_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          item.product_id,
          item.seller_id,
          item.quantity,
          item.price,
          subtotal,
        ]
      );

      await client.query(
        `UPDATE inventory
         SET quantity = quantity - $1,
             updated_at = NOW()
         WHERE product_id = $2`,
        [item.quantity, item.product_id]
      );
    }

    // Clear cart
    await client.query(
      `DELETE FROM cart_items
       WHERE cart_id = (
         SELECT id FROM carts WHERE user_id = $1
       )`,
      [userId]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
      items: cartResult.rows,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Checkout error:", error);

    res.status(500).json({
      success: false,
      message: "Checkout failed",
    });
  } finally {
    client.release();
  }
});

// GET all orders for a user
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT * FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Get orders error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// GET order details
router.get("/:userId/:orderId", async (req, res) => {
  try {
    const { userId, orderId } = req.params;

    const orderResult = await pool.query(
      `SELECT * FROM orders
       WHERE id = $1 AND user_id = $2`,
      [orderId, userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const itemsResult = await pool.query(
      `SELECT oi.*, p.name AS product_name
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = $1`,
      [orderId]
    );

    res.json({
      success: true,
      order: orderResult.rows[0],
      items: itemsResult.rows,
    });
  } catch (error) {
    console.error("Order details error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch order details",
    });
  }
});

export default router;