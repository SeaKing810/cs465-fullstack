const express = require('express');
const router = express.Router();
const tripsController = require('../controllers/trips');

const methodNotAllowed = (req, res) => res
  .set('Allow', 'GET, HEAD, OPTIONS')
  .status(405)
  .json({ message: 'Method not allowed. Use GET to retrieve trips.' });

const options = (req, res) => res.set('Allow', 'GET, HEAD, OPTIONS').sendStatus(204);

router.route('/trips')
  .get(tripsController.tripsList)
  .options(options)
  .all(methodNotAllowed);

router.route('/trips/:tripCode')
  .get(tripsController.tripsFindByCode)
  .options(options)
  .all(methodNotAllowed);

router.use((req, res) => res.status(404).json({ message: 'API endpoint not found.' }));

module.exports = router;
