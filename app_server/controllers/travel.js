/* GET the Travel page through the Handlebars view engine. */
const travel = (req, res) => {
  res.render('travel', {
    title: 'Travlr Getaways | Travel',
    activeTravel: true
  });
};

module.exports = { travel };
