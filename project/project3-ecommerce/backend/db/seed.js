require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');
const UserModel = require('./userModel');
const ProductModel = require('./productModel');

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123';

  if (!UserModel.findByEmail(adminEmail)) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    UserModel.create({ name: 'Admin', email: adminEmail, passwordHash, role: 'admin' });
    console.log(`Created admin account: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`Admin account ${adminEmail} already exists, skipping.`);
  }

  const existingCount = db.prepare(`SELECT COUNT(*) AS c FROM products`).get().c;
  if (existingCount > 0) {
    console.log(`Products table already has ${existingCount} rows, skipping product seed.`);
    return;
  }

  const sampleProducts = [
    {
      name: 'Wireless Noise-Cancelling Headphones',
      description: 'Over-ear headphones with 30-hour battery life and active noise cancellation.',
      price: 129.99,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
      category: 'electronics',
      stock: 25,
    },
    {
      name: 'Stainless Steel Water Bottle',
      description: 'Insulated 750ml bottle, keeps drinks cold for 24 hours.',
      price: 19.99,
      imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600',
      category: 'lifestyle',
      stock: 100,
    },
    {
      name: 'Mechanical Keyboard',
      description: 'Compact 75% layout with hot-swappable switches and RGB backlight.',
      price: 89.5,
      imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600',
      category: 'electronics',
      stock: 15,
    },
    {
      name: '60-Minute Deep Tissue Massage',
      description: 'A bookable service slot with a licensed massage therapist.',
      price: 75,
      imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600',
      category: 'services',
      stock: 8,
    },
    {
      name: 'Yoga Class — Drop-in Session',
      description: 'Bookable 1-hour group yoga class, all levels welcome.',
      price: 22,
      imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600',
      category: 'services',
      stock: 20,
    },
    {
      name: 'Ceramic Pour-Over Coffee Set',
      description: 'Hand-glazed dripper and matching mug, 350ml capacity.',
      price: 34.0,
      imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600',
      category: 'home',
      stock: 40,
    },
  ];

  for (const p of sampleProducts) {
    ProductModel.create(p);
  }
  console.log(`Seeded ${sampleProducts.length} products.`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
