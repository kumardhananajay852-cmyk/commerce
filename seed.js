const fs = require('fs');
const path = require('path');
const db = require('./db');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const products = [
  {
    name: 'Wireless Headphones',
    description: 'Noise-cancelling over-ear headphones with 30-hour battery life.',
    price: 79.99,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop',
    category: 'Electronics',
    stock: 25,
  },
  {
    name: 'Smart Watch',
    description: 'Fitness tracking, heart rate monitor, and smartphone notifications.',
    price: 149.99,
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=300&fit=crop',
    category: 'Electronics',
    stock: 18,
  },
  {
    name: 'Leather Backpack',
    description: 'Durable genuine leather backpack with laptop compartment.',
    price: 89.99,
    image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=300&fit=crop',
    category: 'Accessories',
    stock: 30,
  },
  {
    name: 'Running Shoes',
    description: 'Lightweight breathable running shoes for all terrains.',
    price: 119.99,
    image_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=300&fit=crop',
    category: 'Footwear',
    stock: 40,
  },
  {
    name: 'Coffee Maker',
    description: 'Programmable drip coffee maker with thermal carafe.',
    price: 59.99,
    image_url: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400&h=300&fit=crop',
    category: 'Home',
    stock: 15,
  },
  {
    name: 'Desk Lamp',
    description: 'LED desk lamp with adjustable brightness and color temperature.',
    price: 34.99,
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400&h=300&fit=crop',
    category: 'Home',
    stock: 22,
  },
  {
    name: 'Yoga Mat',
    description: 'Non-slip eco-friendly yoga mat, 6mm thick.',
    price: 29.99,
    image_url: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400&h=300&fit=crop',
    category: 'Fitness',
    stock: 50,
  },
  {
    name: 'Water Bottle',
    description: 'Insulated stainless steel bottle, keeps drinks cold 24 hours.',
    price: 24.99,
    image_url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&h=300&fit=crop',
    category: 'Fitness',
    stock: 60,
  },
  {
    name: 'Sunglasses',
    description: 'Polarized UV400 protection sunglasses with case.',
    price: 45.99,
    image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=300&fit=crop',
    category: 'Accessories',
    stock: 35,
  },
  {
    name: 'Bluetooth Speaker',
    description: 'Portable waterproof speaker with 12-hour playtime.',
    price: 49.99,
    image_url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=300&fit=crop',
    category: 'Electronics',
    stock: 28,
  },
  {
    name: 'Notebook Set',
    description: 'Pack of 3 hardcover ruled notebooks, A5 size.',
    price: 18.99,
    image_url: 'https://images.unsplash.com/photo-1531346878377-a5be20811fd9?w=400&h=300&fit=crop',
    category: 'Stationery',
    stock: 45,
  },
  {
    name: 'Ceramic Mug',
    description: 'Handcrafted 12oz ceramic mug, dishwasher safe.',
    price: 14.99,
    image_url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca0f?w=400&h=300&fit=crop',
    category: 'Home',
    stock: 55,
  },
];

const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;

if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO products (name, description, price, image_url, category, stock) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertMany = db.transaction((items) => {
    for (const p of items) {
      insert.run(p.name, p.description, p.price, p.image_url, p.category, p.stock);
    }
  });
  insertMany(products);
  console.log(`Seeded ${products.length} products.`);
} else {
  console.log(`Database already has ${count} products. Skipping seed.`);
}
