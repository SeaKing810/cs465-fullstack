const Trip = require('../models/travlr');

// A successful collection lookup may return an empty array.
const tripsList = async (req, res, next) => {
  try {
    const trips = await Trip.find({}).exec();
    return res.status(200).json(trips);
  } catch (error) {
    return next(error);
  }
};

const tripsFindByCode = async (req, res, next) => {
  const { tripCode } = req.params;
  if (!tripCode || !/^[A-Za-z0-9_-]{1,40}$/.test(tripCode)) {
    return res.status(400).json({ message: 'A valid tripCode is required.' });
  }
  try {
    // Retain the course guide's FIND contract: a matching trip is a one-item array.
    const trips = await Trip.find({ code: tripCode }).exec();
    if (trips.length === 0) {
      return res.status(404).json({ message: 'Trip not found.' });
    }
    return res.status(200).json(trips);
  } catch (error) {
    return next(error);
  }
};

module.exports = { tripsList, tripsFindByCode };
