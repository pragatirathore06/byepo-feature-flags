require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required');
}

module.exports = {
  PORT: process.env.PORT || 3000,
  JWT_SECRET,
  SUPER_ADMIN: {
    // Static credentials per spec — hardcoded/config-based is explicitly allowed
    email: process.env.SUPER_ADMIN_EMAIL || 'admin@byepo.com',
    password: process.env.SUPER_ADMIN_PASSWORD || 'superadmin123',
  },
};
