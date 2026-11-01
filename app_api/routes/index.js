const express = require('express');
const router = express.Router();
const trips = require('../controllers/trips');
const auth = require('../controllers/authentication');
const authenticateJWT = require('../middleware/authentication');
const methodNotAllowed = allow => (req, res) => res.set('Allow', allow)
  .status(405).json({ message: 'Method not allowed for this endpoint.' });
const options = allow => (req, res) => res.set('Allow', allow).status(204).end();
const collectionMethods = 'GET, HEAD, POST, OPTIONS';
const itemMethods = 'GET, HEAD, PUT, DELETE, OPTIONS';

router.route('/trips')
  .get(trips.tripsList).post(authenticateJWT, trips.tripsAddTrip)
  .options(options(collectionMethods)).all(methodNotAllowed(collectionMethods));
router.route('/trips/:tripCode')
  .get(trips.tripsFindByCode).put(authenticateJWT, trips.tripsUpdateTrip).delete(authenticateJWT, trips.tripsDeleteTrip)
  .options(options(itemMethods)).all(methodNotAllowed(itemMethods));
router.route('/register').post(auth.register).options(options('POST, OPTIONS')).all(methodNotAllowed('POST, OPTIONS'));
router.route('/login').post(auth.login).options(options('POST, OPTIONS')).all(methodNotAllowed('POST, OPTIONS'));
router.use((req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
module.exports = router;
