const Trip = require('../models/travlr');
const sanitizeHtml = require('sanitize-html');

const fields = ['code', 'name', 'length', 'start', 'resort', 'perPerson', 'image', 'description'];
const validCode = code => typeof code === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(code);

// Explicit fields prevent clients from changing IDs or injecting query operators.
function tripBody(body) {
  const values = {};
  for (const field of fields) {
    if (typeof body?.[field] !== 'string' || !body[field].trim()) {
      throw Object.assign(new Error(`The ${field} field is required and must be text.`), { status: 400 });
    }
    values[field] = body[field].trim();
  }
  if (!validCode(values.code)) throw Object.assign(new Error('A valid trip code is required.'), { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}(?:T.*Z)?$/.test(values.start) || Number.isNaN(Date.parse(values.start)) ||
      new Date(values.start).toISOString().slice(0, 10) !== values.start.slice(0, 10)) {
    throw Object.assign(new Error('Provide a valid start date.'), { status: 400 });
  }
  if (!/^[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(values.image)) {
    throw Object.assign(new Error('Provide a local image filename such as reef1.jpg.'), { status: 400 });
  }
  values.description = sanitizeHtml(values.description, {
    allowedTags: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li'], allowedAttributes: {}
  });
  if (!sanitizeHtml(values.description, { allowedTags: [], allowedAttributes: {} }).trim()) {
    throw Object.assign(new Error('A description with readable text is required.'), { status: 400 });
  }
  return values;
}

function handleError(error, res, next) {
  if (error.code === 11000) return res.status(409).json({ message: 'That trip code already exists.' });
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'Check all required fields, the date, and the nonnegative price.' });
  }
  return next(error);
}

const tripsList = async (req, res, next) => {
  try { return res.status(200).json(await Trip.find({}).exec()); }
  catch (error) { return next(error); }
};

const tripsFindByCode = async (req, res, next) => {
  if (!validCode(req.params.tripCode)) return res.status(400).json({ message: 'A valid tripCode is required.' });
  try {
    // Preserve the guide's contract: an individual trip is a one-item array.
    const trips = await Trip.find({ code: req.params.tripCode }).exec();
    if (!trips.length) return res.status(404).json({ message: 'Trip not found.' });
    return res.status(200).json(trips);
  } catch (error) { return next(error); }
};

const tripsAddTrip = async (req, res, next) => {
  try {
    const trip = await Trip.create(tripBody(req.body));
    return res.location(`/api/trips/${trip.code}`).status(201).json(trip);
  } catch (error) { return handleError(error, res, next); }
};

const tripsUpdateTrip = async (req, res, next) => {
  if (!validCode(req.params.tripCode)) return res.status(400).json({ message: 'A valid tripCode is required.' });
  try {
    const values = tripBody(req.body);
    if (values.code !== req.params.tripCode) {
      return res.status(400).json({ message: 'The trip code cannot be changed.' });
    }
    const trip = await Trip.findOneAndUpdate({ code: req.params.tripCode }, { $set: values }, {
      returnDocument: 'after', runValidators: true
    }).exec();
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });
    return res.status(200).json(trip);
  } catch (error) { return handleError(error, res, next); }
};

const tripsDeleteTrip = async (req, res, next) => {
  if (!validCode(req.params.tripCode)) return res.status(400).json({ message: 'A valid tripCode is required.' });
  try {
    const trip = await Trip.findOneAndDelete({ code: req.params.tripCode }).exec();
    if (!trip) return res.status(404).json({ message: 'Trip not found.' });
    return res.status(204).end();
  } catch (error) { return next(error); }
};

module.exports = { tripsList, tripsFindByCode, tripsAddTrip, tripsUpdateTrip, tripsDeleteTrip };
