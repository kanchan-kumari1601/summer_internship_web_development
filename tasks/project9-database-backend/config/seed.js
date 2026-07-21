// Populates the database with sample data for quick testing.
// Run with: npm run seed
const db = require('./database');

const items = [
  { name: 'Wireless Mouse', description: 'Ergonomic 2.4GHz wireless mouse', category: 'Electronics', price: 19.99, quantity: 120 },
  { name: 'Mechanical Keyboard', description: 'RGB backlit mechanical keyboard', category: 'Electronics', price: 59.99, quantity: 75 },
  { name: 'Notebook', description: 'A5 dotted-grid notebook', category: 'Stationery', price: 4.5, quantity: 300 },
  { name: 'Water Bottle', description: 'Insulated stainless steel bottle', category: 'Home', price: 14.0, quantity: 200 },
  { name: 'Desk Lamp', description: 'LED desk lamp with adjustable brightness', category: 'Home', price: 22.5, quantity: 60 }
];

const users = [
  { name: 'Asha Verma', email: 'asha.verma@example.com' },
  { name: 'Rahul Singh', email: 'rahul.singh@example.com' },
  { name: 'Priya Nair', email: 'priya.nair@example.com' }
];

const insertItem = db.prepare(`
  INSERT INTO items (name, description, category, price, quantity)
  VALUES (@name, @description, @category, @price, @quantity)
`);
const insertUser = db.prepare(`
  INSERT INTO users (name, email) VALUES (@name, @email)
`);

db.exec('BEGIN');
try {
  db.prepare('DELETE FROM items').run();
  db.prepare('DELETE FROM users').run();
  for (const item of items) insertItem.run(item);
  for (const user of users) insertUser.run(user);
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}

console.log(`Seeded ${items.length} items and ${users.length} users into the database.`);
