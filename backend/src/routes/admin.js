const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { authenticate } = require('../middleware/auth');
const { validateEmail, validatePassword, safeId } = require('../validate');
const { orgs, users, flags } = require('../db');

const router = express.Router();

// POST /api/admin/signup
router.post('/signup', async (req, res) => {
  const { email, password, org_id } = req.body;

  if (!validateEmail(email)) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }
  if (!validatePassword(password)) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const orgId = safeId(org_id);
  if (!orgId) {
    return res.status(400).json({ error: 'org_id is required' });
  }

  const org = await orgs.findOneAsync({ _id: orgId });
  if (!org) return res.status(404).json({ error: 'Organization not found' });

  const hash = await bcrypt.hash(password, 10);
  try {
    const doc = await users.insertAsync({
      email: email.toLowerCase().trim(),
      password_hash: hash,
      role: 'org_admin',
      org_id: orgId,
      createdAt: new Date().toISOString(),
    });
    const token = jwt.sign(
      { id: doc._id, email: doc.email, role: 'org_admin', org_id: orgId },
      JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.status(201).json({ token });
  } catch (err) {
    if (err.errorType === 'uniqueViolated') {
      return res.status(409).json({ error: 'An account with that email already exists' });
    }
    throw err;
  }
});

// POST /api/admin/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!validateEmail(email) || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = await users.findOneAsync({ email: email.toLowerCase().trim(), role: 'org_admin' });
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign(
    { id: user._id, email: user.email, role: 'org_admin', org_id: user.org_id },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
  res.json({ token });
});

// GET /api/admin/flags
router.get('/flags', authenticate('org_admin'), async (req, res) => {
  const docs = await flags.findAsync({ org_id: req.user.org_id }).sort({ createdAt: -1 });
  res.json(docs.map(f => ({ id: f._id, feature_key: f.feature_key, enabled: f.enabled, created_at: f.createdAt })));
});

// POST /api/admin/flags
router.post('/flags', authenticate('org_admin'), async (req, res) => {
  const { feature_key, enabled = false } = req.body;
  if (typeof feature_key !== 'string' || !feature_key.trim()) {
    return res.status(400).json({ error: 'feature_key is required' });
  }
  const key = feature_key.trim().toLowerCase();
  try {
    const doc = await flags.insertAsync({
      org_id: req.user.org_id,
      feature_key: key,
      org_feature: `${req.user.org_id}:${key}`,
      enabled: Boolean(enabled),
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ id: doc._id, feature_key: doc.feature_key, enabled: doc.enabled, created_at: doc.createdAt });
  } catch (err) {
    if (err.errorType === 'uniqueViolated') {
      return res.status(409).json({ error: 'A flag with that key already exists for your organization' });
    }
    throw err;
  }
});

// PUT /api/admin/flags/:id
router.put('/flags/:id', authenticate('org_admin'), async (req, res) => {
  const flagId = safeId(req.params.id);
  if (!flagId) return res.status(400).json({ error: 'Invalid flag id' });

  const { enabled } = req.body;
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({ error: 'enabled must be a boolean' });
  }

  const flag = await flags.findOneAsync({ _id: flagId, org_id: req.user.org_id });
  if (!flag) return res.status(404).json({ error: 'Flag not found' });

  await flags.updateAsync({ _id: flagId, org_id: req.user.org_id }, { $set: { enabled } });
  // Re-fetch scoped by org_id to maintain tenant isolation guarantee
  const updated = await flags.findOneAsync({ _id: flagId, org_id: req.user.org_id });
  res.json({ id: updated._id, feature_key: updated.feature_key, enabled: updated.enabled, created_at: updated.createdAt });
});

// DELETE /api/admin/flags/:id
router.delete('/flags/:id', authenticate('org_admin'), async (req, res) => {
  const flagId = safeId(req.params.id);
  if (!flagId) return res.status(400).json({ error: 'Invalid flag id' });

  const flag = await flags.findOneAsync({ _id: flagId, org_id: req.user.org_id });
  if (!flag) return res.status(404).json({ error: 'Flag not found' });

  await flags.removeAsync({ _id: flagId, org_id: req.user.org_id });
  res.status(204).send();
});

module.exports = router;
