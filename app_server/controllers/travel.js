const fs = require('node:fs');
const path = require('node:path');

// Module 3 prototype data is loaded once at startup; restart after editing it.
const trips = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', '..', 'data', 'trips.json'), 'utf8'
));

/* GET the Travel page through the Handlebars view engine. */
const travel = (req, res) => {
  res.render('travel', {
    title: 'Travlr Getaways | Travel',
    activeTravel: true,
    trips
  });
};

module.exports = { travel };
