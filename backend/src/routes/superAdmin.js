const express = require('express');
const jwt = require('jsonwebtoken');
const { SUPER_ADMIN, JWT_SECRET } = require('../config');
const { authenticate } = require('../middleware/auth');
const { orgs } = require('../db');

const router = express.Router();

// POST /api/super-admin/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  if (email !== SUPER_ADMIN.email || password !== SUPER_ADMIN.password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ role: 'super_admin', email }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

// GET /api/super-admin/orgs
router.get('/orgs', authenticate('super_admin'), async (req, res) => {
  const docs = await orgs.findAsync({}).sort({ createdAt: -1 });
  res.json(docs.map(o => ({ id: o._id, name: o.name, created_at: o.createdAt })));
});

// POST /api/super-admin/orgs
router.post('/orgs', authenticate('super_admin'), async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Organization name is required' });
  }
  try {
    const doc = await orgs.insertAsync({ name: name.trim(), createdAt: new Date().toISOString() });
    res.status(201).json({ id: doc._id, name: doc.name, created_at: doc.createdAt });
  } catch (err) {
    if (err.errorType === 'uniqueViolated') {
      return res.status(409).json({ error: 'An organization with that name already exists' });
    }
    throw err;
  }
});

module.exports = router;
