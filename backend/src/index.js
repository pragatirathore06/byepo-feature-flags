const express = require('express');
const cors = require('cors');
const { PORT } = require('./config');
const { orgs } = require('./db');

const superAdminRoutes = require('./routes/superAdmin');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');

const app = express();

app.use(cors());
app.use(express.json());

// Public: list orgs (used by signup forms in both admin & user frontends)
app.get('/api/orgs', async (req, res) => {
  const docs = await orgs.findAsync({}).sort({ name: 1 });
  res.json(docs.map(o => ({ id: o._id, name: o.name })));
});

app.use('/api/super-admin', superAdminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Feature Flag API running on http://localhost:${PORT}`);
});
