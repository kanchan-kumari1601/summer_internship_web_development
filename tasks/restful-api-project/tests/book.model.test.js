const test = require('node:test');
const assert = require('node:assert/strict');

const Book = require('../models/book');
const { ValidationError, NotFoundError } = require('../lib/errors');

test.beforeEach(() => Book._resetForTests());

test('validateBookInput: accepts a fully valid book', () => {
  const value = Book.validateBookInput({
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    year: 2021,
    genre: 'Science Fiction',
    inStock: true,
  });
  assert.equal(value.title, 'Project Hail Mary');
  assert.equal(value.year, 2021);
});

test('validateBookInput: rejects missing required fields on create', () => {
  assert.throws(
    () => Book.validateBookInput({ title: 'Only a title' }),
    (err) => {
      assert.ok(err instanceof ValidationError);
      const fields = err.details.map(d => d.field);
      assert.ok(fields.includes('author'));
      assert.ok(fields.includes('year'));
      return true;
    }
  );
});

test('validateBookInput: allows missing fields when partial (PATCH)', () => {
  const value = Book.validateBookInput({ inStock: false }, { partial: true });
  assert.deepEqual(value, { inStock: false });
});

test('validateBookInput: rejects a non-integer or out-of-range year', () => {
  assert.throws(() =>
    Book.validateBookInput({ title: 'T', author: 'A', year: 1200 })
  );
  assert.throws(() =>
    Book.validateBookInput({ title: 'T', author: 'A', year: 2099.5 })
  );
});

test('validateBookInput: rejects unknown fields', () => {
  assert.throws(
    () => Book.validateBookInput({ title: 'T', author: 'A', year: 2000, oops: true }),
    (err) => {
      assert.ok(err instanceof ValidationError);
      assert.ok(err.details.some(d => d.field === 'oops'));
      return true;
    }
  );
});

test('validateBookInput: trims whitespace on string fields', () => {
  const value = Book.validateBookInput({ title: '  Dune  ', author: ' Herbert ', year: 1965 });
  assert.equal(value.title, 'Dune');
  assert.equal(value.author, 'Herbert');
});

test('create: assigns an incrementing id and defaults inStock to true', () => {
  const book = Book.create({ title: 'New Book', author: 'Someone', year: 2020 });
  assert.equal(typeof book.id, 'number');
  assert.equal(book.inStock, true);
});

test('getById: throws NotFoundError for a missing id', () => {
  assert.throws(() => Book.getById(9999), NotFoundError);
});

test('remove: deletes the book and returns it', () => {
  const removed = Book.remove(1);
  assert.equal(removed.id, 1);
  assert.throws(() => Book.getById(1), NotFoundError);
});

test('list: filters by author (case-insensitive, partial match)', () => {
  const { items } = Book.list({ author: 'tolkien' });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'The Hobbit');
});

test('list: filters by inStock', () => {
  const { items } = Book.list({ inStock: false });
  assert.ok(items.every(b => b.inStock === false));
});

test('list: paginates results', () => {
  const { items, total } = Book.list({ page: 1, limit: 2 });
  assert.equal(items.length, 2);
  assert.equal(total, 3);
});
