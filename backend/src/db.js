const Datastore = require('@seald-io/nedb');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
require('fs').mkdirSync(dataDir, { recursive: true });

const orgs  = new Datastore({ filename: path.join(dataDir, 'orgs.db'),  autoload: true });
const users = new Datastore({ filename: path.join(dataDir, 'users.db'), autoload: true });
const flags = new Datastore({ filename: path.join(dataDir, 'flags.db'), autoload: true });

// Unique indexes
orgs.ensureIndex({ fieldName: 'name', unique: true });
users.ensureIndex({ fieldName: 'email', unique: true });
flags.ensureIndex({ fieldName: 'org_feature', unique: true }); // composite: "<org_id>:<feature_key>"

module.exports = { orgs, users, flags };
