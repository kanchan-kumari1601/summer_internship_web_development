const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const server = createApp();

server.listen(PORT, () => {
  console.log(`Library RESTful API listening on http://localhost:${PORT}`);
  console.log(`Try: curl http://localhost:${PORT}/api/books`);
});
