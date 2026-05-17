const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const { search, category } = req.query;
  let sql = 'SELECT * FROM products WHERE stock > 0';
  const params = [];

  if (search) {
    sql += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }

  sql += ' ORDER BY name ASC';

  const products = db.prepare(sql).all(...params);
  res.json({ products });
});

router.get('/categories', (req, res) => {
  const rows = db
    .prepare('SELECT DISTINCT category FROM products ORDER BY category')
    .all();
  res.json({ categories: rows.map((r) => r.category) });
});

router.get('/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.json({ product });
});

module.exports = router;
