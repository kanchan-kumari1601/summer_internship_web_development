// Populates the database with a demo account and sample tasks.
// Run with: npm run seed
const db = require('./database');
const { hashPassword } = require('../utils/auth');

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demo1234';

db.exec('BEGIN');
try {
  db.prepare('DELETE FROM tasks').run();
  db.prepare('DELETE FROM users').run();

  const { hash, salt } = hashPassword(DEMO_PASSWORD);
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, password_salt, role)
    VALUES (@name, @email, @password_hash, @password_salt, @role)
  `);
  const userInfo = insertUser.run({
    name: 'Demo User',
    email: DEMO_EMAIL,
    password_hash: hash,
    password_salt: salt,
    role: 'user'
  });
  const userId = userInfo.lastInsertRowid;

  const tasks = [
    { title: 'Draft Q3 summary report', description: 'Pull numbers from the finance sheet and summarize', status: 'in_progress', priority: 'high', due_date: '2026-08-05' },
    { title: 'Review pull request #142', description: 'Check the new auth middleware', status: 'pending', priority: 'medium', due_date: '2026-07-22' },
    { title: 'Update onboarding docs', description: '', status: 'completed', priority: 'low', due_date: null },
    { title: 'Plan sprint retro', description: 'Book room and prep discussion topics', status: 'pending', priority: 'medium', due_date: '2026-07-25' },
    { title: 'Fix login redirect bug', description: 'Reported by QA on staging', status: 'in_progress', priority: 'high', due_date: '2026-07-21' }
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (user_id, title, description, status, priority, due_date)
    VALUES (@user_id, @title, @description, @status, @priority, @due_date)
  `);
  for (const t of tasks) {
    insertTask.run({ user_id: userId, ...t });
  }

  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}

console.log('Seeded 1 demo user and 5 tasks.');
console.log(`Demo login -> email: ${DEMO_EMAIL}  password: ${DEMO_PASSWORD}`);
