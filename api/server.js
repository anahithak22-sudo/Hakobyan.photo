const express = require('express');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');

const app  = express();
const PORT = process.env.PORT || 3000;
const DB   = path.join(__dirname, 'reviews.json');

// ── middleware ──────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── helpers ─────────────────────────────────────────────
function readDB() {
  if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]');
  return JSON.parse(fs.readFileSync(DB, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DB, JSON.stringify(data, null, 2));
}

function validate(body) {
  const errors = [];
  if (!body.name || !body.name.trim())   errors.push('name is required');
  if (!body.text || !body.text.trim())   errors.push('text is required');
  if (!body.rating || body.rating < 1 || body.rating > 5)
    errors.push('rating must be between 1 and 5');
  return errors;
}

// ── GET /api/reviews ─────────────────────────────────────
// Returns all reviews, newest first
app.get('/api/reviews', (req, res) => {
  const reviews = readDB();
  res.json(reviews);
});

// ── GET /api/reviews/:id ─────────────────────────────────
app.get('/api/reviews/:id', (req, res) => {
  const reviews = readDB();
  const review  = reviews.find(r => r.id === req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found' });
  res.json(review);
});

// ── POST /api/reviews ────────────────────────────────────
// Body: { name, text, rating (1–5), session? }
app.post('/api/reviews', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const reviews = readDB();
  const review  = {
    id:        crypto.randomUUID(),
    name:      req.body.name.trim(),
    session:   (req.body.session || '').trim(),
    text:      req.body.text.trim(),
    rating:    parseInt(req.body.rating),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  reviews.unshift(review);
  writeDB(reviews);

  res.status(201).json(review);
});

// ── PUT /api/reviews/:id ─────────────────────────────────
// Body: { name?, text?, rating?, session? }
app.put('/api/reviews/:id', (req, res) => {
  const reviews = readDB();
  const index   = reviews.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Review not found' });

  const errors = validate({ ...reviews[index], ...req.body });
  if (errors.length) return res.status(400).json({ errors });

  const updated = {
    ...reviews[index],
    name:      (req.body.name    || reviews[index].name).trim(),
    session:   (req.body.session !== undefined ? req.body.session : reviews[index].session || '').trim(),
    text:      (req.body.text    || reviews[index].text).trim(),
    rating:    req.body.rating   ? parseInt(req.body.rating) : reviews[index].rating,
    updatedAt: new Date().toISOString(),
  };

  reviews[index] = updated;
  writeDB(reviews);

  res.json(updated);
});

// ── DELETE /api/reviews/:id ──────────────────────────────
app.delete('/api/reviews/:id', (req, res) => {
  const reviews = readDB();
  const index   = reviews.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Review not found' });

  reviews.splice(index, 1);
  writeDB(reviews);

  res.status(204).send();
});

// ── 404 fallback ─────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── start ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  Hakobyan Photography API`);
  console.log(`  ─────────────────────────`);
  console.log(`  Running on http://localhost:${PORT}`);
  console.log(`\n  Endpoints:`);
  console.log(`  GET    /api/reviews`);
  console.log(`  GET    /api/reviews/:id`);
  console.log(`  POST   /api/reviews`);
  console.log(`  PUT    /api/reviews/:id`);
  console.log(`  DELETE /api/reviews/:id\n`);
});
