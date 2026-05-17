const express = require('express');
const Stripe = require('stripe');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

router.get('/config', (req, res) => {
  res.json({ publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '' });
});

router.post('/create-session', requireAuth, async (req, res) => {
  if (!stripe) {
    return res.status(503).json({
      error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to your .env file.',
    });
  }

  const items = db
    .prepare(
      `SELECT ci.quantity, p.id, p.name, p.price, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?`
    )
    .all(req.session.userId);

  if (items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  for (const item of items) {
    if (item.quantity > item.stock) {
      return res.status(400).json({ error: `${item.name} has insufficient stock.` });
    }
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const orderResult = db
    .prepare('INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)')
    .run(req.session.userId, total, 'pending');

  const orderId = orderResult.lastInsertRowid;
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)'
  );

  for (const item of items) {
    insertItem.run(orderId, item.id, item.quantity, item.price);
  }

  const lineItems = items.map((item) => ({
    price_data: {
      currency: 'usd',
      product_data: { name: item.name },
      unit_amount: Math.round(item.price * 100),
    },
    quantity: item.quantity,
  }));

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: lineItems,
      success_url: `${req.protocol}://${req.get('host')}/checkout-success.html?order=${orderId}`,
      cancel_url: `${req.protocol}://${req.get('host')}/cart.html`,
      metadata: { orderId: String(orderId), userId: String(req.session.userId) },
    });

    db.prepare('UPDATE orders SET stripe_session_id = ? WHERE id = ?').run(
      session.id,
      orderId
    );

    res.json({ sessionId: session.id, url: session.url });
  } catch (err) {
    db.prepare("UPDATE orders SET status = 'failed' WHERE id = ?").run(orderId);
    res.status(500).json({ error: err.message });
  }
});

router.post('/demo-order', requireAuth, (req, res) => {
  const items = db
    .prepare(
      `SELECT ci.quantity, p.id, p.name, p.price, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ?`
    )
    .all(req.session.userId);

  if (items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  for (const item of items) {
    if (item.quantity > item.stock) {
      return res.status(400).json({ error: `${item.name} has insufficient stock.` });
    }
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const orderResult = db
    .prepare('INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)')
    .run(req.session.userId, total, 'pending');

  const orderId = orderResult.lastInsertRowid;
  const insertItem = db.prepare(
    'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)'
  );

  for (const item of items) {
    insertItem.run(orderId, item.id, item.quantity, item.price);
  }

  completeOrder(orderId, req.session.userId);
  res.json({ orderId, message: 'Demo order completed.' });
});

router.post('/demo-complete', requireAuth, (req, res) => {
  const { orderId } = req.body;
  const order = db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(orderId, req.session.userId);

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  completeOrder(orderId, req.session.userId);
  res.json({ message: 'Order completed (demo mode).' });
});

function completeOrder(orderId, userId) {
  const orderItems = db
    .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
    .all(orderId);

  const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
  for (const item of orderItems) {
    updateStock.run(item.quantity, item.product_id);
  }

  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
  db.prepare("UPDATE orders SET status = 'paid' WHERE id = ?").run(orderId);
}

router.get('/orders', requireAuth, (req, res) => {
  const orders = db
    .prepare(
      `SELECT o.id, o.total, o.status, o.created_at,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) AS item_count
       FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC`
    )
    .all(req.session.userId);
  res.json({ orders });
});

module.exports = { router, completeOrder };
