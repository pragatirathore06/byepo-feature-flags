const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email);
}

function validatePassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

// Reject anything that isn't a plain string — prevents NeDB operator injection
// e.g. { org_id: { "$gt": "" } } passed as JSON body would match all documents
function safeId(val) {
  if (typeof val !== 'string' || !val.trim()) return null;
  return val.trim();
}

module.exports = { validateEmail, validatePassword, safeId };
