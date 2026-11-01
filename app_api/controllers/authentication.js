const passport = require('passport');
const User = require('../models/user');
function credentials(body, registering = false) {
  if (typeof body?.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) || body.email.length > 254 ||
      typeof body.password !== 'string' || !body.password || body.password.length > 128 ||
      (registering && (body.password.length < 12 || typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 100))) {
    return false;
  }
  return true;
}
const register = async (req, res, next) => {
  if (!credentials(req.body, true)) return res.status(400).json({ message: 'Provide a name, valid email, and a password of 12 to 128 characters.' });
  try {
    // Course scope: registered accounts are administrators. Do not publish open registration.
    const user = new User({ email: req.body.email, name: req.body.name });
    await user.setPassword(req.body.password);
    await user.save();
    return res.status(201).set('Cache-Control', 'no-store').json({ token: user.generateJWT() });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That email is already registered.' });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Check the registration fields.' });
    return next(error);
  }
};
const login = (req, res, next) => {
  if (!credentials(req.body)) return res.status(400).json({ message: 'A valid email and password are required.' });
  passport.authenticate('local', { session: false }, (error, user, info) => {
    if (error) return next(error);
    if (!user) return res.status(401).json(info);
    return res.status(200).set('Cache-Control', 'no-store').json({ token: user.generateJWT() });
  })(req, res, next);
};
module.exports = { register, login };
