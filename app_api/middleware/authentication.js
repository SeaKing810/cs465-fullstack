const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const security = require('../config/security');
const User = require('../models/user');
module.exports = async function authenticateJWT(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
  const deny = () => res.status(401).set('WWW-Authenticate', 'Bearer').json({ message: 'Please log in with a valid, unexpired token.' });
  if (!match) return deny();
  let payload;
  try {
    payload = jwt.verify(match[1], security.secret, {
      algorithms: ['HS256'], issuer: security.issuer, audience: security.audience
    });
  } catch { return deny(); }
  if (!payload || typeof payload !== 'object' || typeof payload.exp !== 'number' || !mongoose.isObjectIdOrHexString(payload._id)) return deny();
  try {
    if (!(await User.exists({ _id: payload._id }))) return deny();
    req.auth = payload;
    return next();
  } catch (error) { return next(error); }
};
