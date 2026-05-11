const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "results.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const BURGER_LABELS = {
  classic:   { name: "The OG",             emoji: "🍔" },
  spicy:     { name: "The Firecracker",     emoji: "🌶️" },
  veggie:    { name: "The Earth Child",     emoji: "🌿" },
  double:    { name: "The Overachiever",    emoji: "💪" },
  truffle:   { name: "The Connoisseur",     emoji: "🎩" },
  bbq:       { name: "The Social Smoker",   emoji: "🔥" },
  korean:    { name: "The Wildcard",        emoji: "🌀" },
  breakfast: { name: "The Rule-Breaker",    emoji: "⚡" },
};

function loadResults() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveResults(results) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(results, null, 2));
}

// Submit a completed test
app.post("/api/submit", (req, res) => {
  const { sessionId, answers, burger, scores } = req.body;
  if (!burger || !answers || !sessionId) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const results = loadResults();

  // Prevent duplicate submissions from same session
  const existing = results.findIndex(r => r.sessionId === sessionId);
  const entry = {
    id: existing >= 0 ? results[existing].id : crypto.randomUUID(),
    sessionId,
    timestamp: new Date().toISOString(),
    answers,
    burger,
    scores,
    burgerLabel: BURGER_LABELS[burger] || { name: burger, emoji: "🍔" },
  };

  if (existing >= 0) {
    results[existing] = entry;
  } else {
    results.push(entry);
  }

  saveResults(results);
  res.json({ ok: true });
});

// Admin: get all results
app.get("/api/results", (req, res) => {
  const results = loadResults();

  const counts = {};
  Object.keys(BURGER_LABELS).forEach(k => counts[k] = 0);
  results.forEach(r => {
    if (counts[r.burger] !== undefined) counts[r.burger]++;
  });

  res.json({
    total: results.length,
    counts,
    burgerLabels: BURGER_LABELS,
    entries: results.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      burger: r.burger,
      burgerLabel: r.burgerLabel,
      scores: r.scores,
      answers: r.answers,
    })),
  });
});

// Admin page is served as a static file from /public/admin.html
// but also accessible at /admin for convenience
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.listen(PORT, () => {
  console.log(`\n🍔  Hamburger test running at http://localhost:${PORT}`);
  console.log(`📊  Admin dashboard at    http://localhost:${PORT}/admin\n`);
});
