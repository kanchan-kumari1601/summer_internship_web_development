// In-memory "database". Resets every time the server restarts —
// swap this out for a real database in a production build.

let taskIdSeq = 4;
const tasks = [
  { id: 1, text: 'Bring a headlamp with spare batteries', priority: 'med', done: false },
  { id: 2, text: 'Check the weather the night before', priority: 'high', done: false },
  { id: 3, text: 'Refill water bottles at the trailhead', priority: 'low', done: true },
];

const products = [
  { id: 1, name: 'Waxed Canvas Rucksack', category: 'Packs', price: 128 },
  { id: 2, name: 'Alpine Wool Base Layer', category: 'Apparel', price: 64 },
  { id: 3, name: 'Brass Compass, Field Edition', category: 'Navigation', price: 42 },
  { id: 4, name: 'Titanium Camp Stove', category: 'Cooking', price: 89 },
  { id: 5, name: 'Ridge Line Tent, 2-Person', category: 'Shelter', price: 340 },
  { id: 6, name: 'Merino Trail Socks (3-pack)', category: 'Apparel', price: 28 },
];

module.exports = {
  tasks,
  products,
  nextTaskId: () => taskIdSeq++,
};
