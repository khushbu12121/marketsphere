import { Router } from "express";
import { pool } from "../../config/database";
import {
  authenticateToken,
  authorizeSelf,
} from "../../middleware/auth.middleware";

const router = Router();

router.use(authenticateToken);

// CHECKOUT
router.post("/checkout/:userId", authorizeSelf, async (req, res) => {
  const client = await pool.connect();

  try {
    const { userId } = req.params;

    await client.query("BEGIN");

    const cartResult = await client.query(
      `SELECT ci.product_id, ci.quantity, p.price, p.name,
              p.seller_id, i.quantity AS stock,
              i.reserved_quantity
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN products p ON p.id = ci.product_id
       JOIN inventory i ON i.product_id = p.id
       WHERE c.user_id = $1
       FOR UPDATE OF i`,
      [userId]
    );

    if (cartResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    let totalAmount = 0;

    for (const item of cartResult.rows) {
      const available = item.stock - item.reserved_quantity;

      if (available < item.quantity) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.name}`,
        });
      }

      totalAmount += Number(item.price) * item.quantity;
    }

    const orderNumber = `MS-${Date.now()}`;

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, order_number, status, total_amount)
       VALUES ($1, $2, 'pending', $3)
       RETURNING *`,
      [userId, orderNumber, totalAmount]
    );

    const order = orderResult.rows[0];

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

    await client.query(
      `DELETE FROM cart_items
       WHERE cart_id = (SELECT id FROM carts WHERE user_id = $1)`,
      [userId]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Checkout failed",
    });
  } finally {
    client.release();
  }
});

// GET USER'S ORDERS
router.get("/:userId", authorizeSelf, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT id, order_number, status, total_amount, created_at
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// GET ORDER DETAILS
router.get("/:userId/:orderId", authorizeSelf, async (req, res) => {
  try {
    const { userId, orderId } = req.params;

    const orderResult = await pool.query(
      `SELECT *
       FROM orders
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
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1`,
      [orderId]
    );

    res.json({
      success: true,
      order: orderResult.rows[0],
      items: itemsResult.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch order details",
    });
  }
});

export default router;