const express = require('express');
const cors = require('cors');
const path = require('path');
const { PORT } = require('./config');
const { orgs } = require('./db');

const superAdminRoutes = require('./routes/superAdmin');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');

const app = express();

app.use(cors());
app.use(express.json());

// Serve the three frontend apps as static files
const frontendRoot = path.join(__dirname, '..', '..', 'frontend-super-admin');
const frontendAdmin = path.join(__dirname, '..', '..', 'frontend-admin');
const frontendUser  = path.join(__dirname, '..', '..', 'frontend-user');

app.use('/super-admin', express.static(frontendRoot));
app.use('/admin',       express.static(frontendAdmin));
app.use('/user',        express.static(frontendUser));

// Landing page
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Feature Flag System</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f4f6f9; display: flex;
           justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
    .box { background: #fff; border-radius: 10px; padding: 40px 48px;
           box-shadow: 0 2px 8px rgba(0,0,0,.1); text-align: center; max-width: 420px; }
    h1 { font-size: 1.4rem; margin-bottom: 8px; }
    p  { color: #666; font-size: .9rem; margin-bottom: 28px; }
    a  { display: block; padding: 12px; border-radius: 6px; margin-bottom: 12px;
         text-decoration: none; font-weight: 600; font-size: .95rem; }
    .sa { background: #1a1a2e; color: #fff; }
    .ad { background: #2c3e7a; color: #fff; }
    .us { background: #27ae60; color: #fff; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Feature Flag System</h1>
    <p>Select a portal to continue</p>
    <a class="sa" href="/super-admin">Super Admin Portal</a>
    <a class="ad" href="/admin">Organization Admin Portal</a>
    <a class="us" href="/user">End User Portal</a>
  </div>
</body>
</html>`);
});

// Public: list orgs (used by signup forms)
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
  console.log(`\nFeature Flag System running at http://localhost:${PORT}\n`);
  console.log(`  Super Admin → http://localhost:${PORT}/super-admin`);
  console.log(`  Admin       → http://localhost:${PORT}/admin`);
  console.log(`  User        → http://localhost:${PORT}/user\n`);
});
