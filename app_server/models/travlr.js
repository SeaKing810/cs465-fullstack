const mongoose = require('mongoose');

// Match the Module Four data contract; MongoDB stores start as a BSON Date.
const tripSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, index: true },
  name: { type: String, required: true, trim: true, index: true },
  length: { type: String, required: true, trim: true },
  start: { type: Date, required: true },
  resort: { type: String, required: true, trim: true },
  perPerson: {
    type: String,
    required: true,
    match: [/^\d+(?:\.\d{2})?$/, 'Price must be a nonnegative amount, such as 799.00.']
  },
  image: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true }
}, { collection: 'trips', bufferCommands: false });

module.exports = mongoose.model('trips', tripSchema);
