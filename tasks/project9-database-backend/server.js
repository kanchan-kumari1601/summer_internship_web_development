require('dotenv').config();
const express = require('express');
const cors = require('cors');

const itemsRouter = require('./routes/items');
const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware ------------------------------------------------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});

// --- Routes ------------------------------------------------------------
app.get('/', (req, res) => {
  res.json({
    message: 'Project 9: Database-Driven Backend API',
    status: 'running',
    endpoints: {
      items: {
        'GET    /api/items': 'List all items (supports ?category=&search=&limit=&offset=)',
        'GET    /api/items/:id': 'Get a single item',
        'POST   /api/items': 'Create a new item',
        'PUT    /api/items/:id': 'Update an item',
        'DELETE /api/items/:id': 'Delete an item'
      },
      users: {
        'GET    /api/users': 'List all users (supports ?limit=&offset=)',
        'GET    /api/users/:id': 'Get a single user',
        'POST   /api/users': 'Create a new user',
        'PUT    /api/users/:id': 'Update a user',
        'DELETE /api/users/:id': 'Delete a user'
      },
      health: {
        'GET /api/health': 'Health check'
      }
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/items', itemsRouter);
app.use('/api/users', usersRouter);

// --- 404 handler ------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// --- Global error handler ---------------------------------------------------
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API docs available at http://localhost:${PORT}/`);
});

module.exports = app;
