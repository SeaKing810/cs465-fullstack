require('dotenv').config({ quiet: true });
const secret = process.env.JWT_SECRET;
if (typeof secret !== 'string' || secret.length < 32) {
  throw new Error('Set JWT_SECRET to at least 32 random characters in .env. Run npm run setup first.');
}
module.exports = { secret, issuer: 'travlr-api', audience: 'travlr-admin' };
