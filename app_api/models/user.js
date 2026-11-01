const mongoose = require('mongoose');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const jwt = require('jsonwebtoken');
const security = require('../config/security');
const derive = promisify(crypto.pbkdf2);
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  hash: { type: String, required: true, select: false },
  salt: { type: String, required: true, select: false },
  iterations: { type: Number, default: 210000, select: false }
}, { collection: 'users', bufferCommands: false });
// A random salt and asynchronous PBKDF2 avoid plaintext storage and blocking Node.
userSchema.methods.setPassword = async function(password) {
  this.salt = crypto.randomBytes(16).toString('hex');
  this.iterations = 210000;
  this.hash = (await derive(password, this.salt, this.iterations, 64, 'sha512')).toString('hex');
};
userSchema.methods.validPassword = async function(password) {
  if (!this.hash || !this.salt) return false;
  const actual = await derive(password, this.salt, this.iterations, 64, 'sha512');
  const expected = Buffer.from(this.hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};
userSchema.methods.generateJWT = function() {
  return jwt.sign({ _id: this._id.toString(), email: this.email, name: this.name }, security.secret,
    { algorithm: 'HS256', expiresIn: '1h', issuer: security.issuer, audience: security.audience });
};
module.exports = mongoose.model('users', userSchema);
