const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const file = path.join(__dirname, '..', '.env');
try {
  fs.writeFileSync(file, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}\nMONGODB_URI=mongodb://127.0.0.1:27017/travlr_module7\n`, { flag: 'wx', mode: 0o600 });
  console.log('Created .env with a unique local signing secret. Next: npm run seed');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Existing .env preserved.');
}
