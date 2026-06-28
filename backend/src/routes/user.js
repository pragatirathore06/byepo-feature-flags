const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { authenticate } = require('../middleware/auth');
const { validateEmail, validatePassword, safeId } = require('../validate');
const { orgs, users, flags } = require('../db');

const router = express.Router();

// POST /api/user/signup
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
      role: 'end_user',
      org_id: orgId,
      createdAt: new Date().toISOString(),
    });
    const token = jwt.sign(
      { id: doc._id, email: doc.email, role: 'end_user', org_id: orgId },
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

// POST /api/user/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!validateEmail(email) || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = await users.findOneAsync({ email: email.toLowerCase().trim(), role: 'end_user' });
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign(
    { id: user._id, email: user.email, role: 'end_user', org_id: user.org_id },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
  res.json({ token });
});

// POST /api/user/check
router.post('/check', authenticate('end_user'), async (req, res) => {
  const { feature_key } = req.body;
  if (typeof feature_key !== 'string' || !feature_key.trim()) {
    return res.status(400).json({ error: 'feature_key is required' });
  }
  const key = feature_key.trim().toLowerCase();
  const flag = await flags.findOneAsync({ org_id: req.user.org_id, feature_key: key });
  if (!flag) {
    return res.status(404).json({ error: 'Feature flag not found for your organization' });
  }
  res.json({ feature_key: key, enabled: flag.enabled });
});

module.exports = router;
