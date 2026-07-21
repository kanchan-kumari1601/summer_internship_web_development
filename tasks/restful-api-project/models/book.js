const { ValidationError, NotFoundError } = require('../lib/errors');

const CURRENT_YEAR = new Date().getFullYear();
let idSeq = 4;

let books = [
  { id: 1, title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'Science Fiction', inStock: true },
  { id: 2, title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, genre: 'Fantasy', inStock: true },
  { id: 3, title: 'Educated', author: 'Tara Westover', year: 2018, genre: 'Memoir', inStock: false },
];

// ---- validation ----
// `partial: true` is used for PATCH, where any field may be omitted;
// PUT and POST use partial: false, so every required field must be present.
function validateBookInput(data, { partial = false } = {}) {
  const errors = [];
  const value = {};

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new ValidationError([{ field: 'body', message: 'Request body must be a JSON object' }]);
  }

  // title
  if (data.title !== undefined) {
    if (typeof data.title !== 'string' || !data.title.trim()) {
      errors.push({ field: 'title', message: 'must be a non-empty string' });
    } else if (data.title.length > 200) {
      errors.push({ field: 'title', message: 'must be 200 characters or fewer' });
    } else {
      value.title = data.title.trim();
    }
  } else if (!partial) {
    errors.push({ field: 'title', message: 'is required' });
  }

  // author
  if (data.author !== undefined) {
    if (typeof data.author !== 'string' || !data.author.trim()) {
      errors.push({ field: 'author', message: 'must be a non-empty string' });
    } else {
      value.author = data.author.trim();
    }
  } else if (!partial) {
    errors.push({ field: 'author', message: 'is required' });
  }

  // year
  if (data.year !== undefined) {
    if (!Number.isInteger(data.year) || data.year < 1450 || data.year > CURRENT_YEAR + 1) {
      errors.push({ field: 'year', message: `must be an integer between 1450 and ${CURRENT_YEAR + 1}` });
    } else {
      value.year = data.year;
    }
  } else if (!partial) {
    errors.push({ field: 'year', message: 'is required' });
  }

  // genre (optional)
  if (data.genre !== undefined) {
    if (typeof data.genre !== 'string' || !data.genre.trim()) {
      errors.push({ field: 'genre', message: 'must be a non-empty string when provided' });
    } else {
      value.genre = data.genre.trim();
    }
  }

  // inStock (optional, defaults to true on create)
  if (data.inStock !== undefined) {
    if (typeof data.inStock !== 'boolean') {
      errors.push({ field: 'inStock', message: 'must be a boolean' });
    } else {
      value.inStock = data.inStock;
    }
  }

  // reject unknown fields to catch typos early
  const allowed = ['title', 'author', 'year', 'genre', 'inStock'];
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) {
      errors.push({ field: key, message: 'is not a recognized field' });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors);
  }

  return value;
}

// ---- data operations ----
function list({ author, genre, inStock, page = 1, limit = 20 } = {}) {
  let result = books;

  if (author) result = result.filter(b => b.author.toLowerCase().includes(author.toLowerCase()));
  if (genre) result = result.filter(b => (b.genre || '').toLowerCase() === genre.toLowerCase());
  if (inStock !== undefined) result = result.filter(b => b.inStock === inStock);

  const total = result.length;
  const start = (page - 1) * limit;
  const pageItems = result.slice(start, start + limit);

  return { items: pageItems, total, page, limit };
}

function getById(id) {
  const book = books.find(b => b.id === id);
  if (!book) throw new NotFoundError('Book', id);
  return book;
}

function create(data) {
  const value = validateBookInput(data, { partial: false });
  const book = {
    id: idSeq++,
    title: value.title,
    author: value.author,
    year: value.year,
    genre: value.genre ?? null,
    inStock: value.inStock ?? true,
  };
  books.push(book);
  return book;
}

function replace(id, data) {
  const existing = getById(id);
  const value = validateBookInput(data, { partial: false });
  Object.assign(existing, {
    title: value.title,
    author: value.author,
    year: value.year,
    genre: value.genre ?? null,
    inStock: value.inStock ?? true,
  });
  return existing;
}

function patch(id, data) {
  const existing = getById(id);
  const value = validateBookInput(data, { partial: true });
  Object.assign(existing, value);
  return existing;
}

function remove(id) {
  const index = books.findIndex(b => b.id === id);
  if (index === -1) throw new NotFoundError('Book', id);
  const [removed] = books.splice(index, 1);
  return removed;
}

// Test-only helper: restores the store to its seed state between test files.
function _resetForTests() {
  idSeq = 4;
  books = [
    { id: 1, title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'Science Fiction', inStock: true },
    { id: 2, title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, genre: 'Fantasy', inStock: true },
    { id: 3, title: 'Educated', author: 'Tara Westover', year: 2018, genre: 'Memoir', inStock: false },
  ];
}

module.exports = { validateBookInput, list, getById, create, replace, patch, remove, _resetForTests };
