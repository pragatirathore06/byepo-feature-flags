require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'byepo-flag-system-secret-2026',
  SUPER_ADMIN: {
    email: process.env.SUPER_ADMIN_EMAIL || 'admin@byepo.com',
    password: process.env.SUPER_ADMIN_PASSWORD || 'superadmin123',
  },
};
