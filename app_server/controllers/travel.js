// The website consumes the shared API; only app_api accesses MongoDB.
const sanitizeHtml = require('sanitize-html');
const travel = async (req, res) => {
  const apiBase = req.app.locals.apiBaseUrl || process.env.API_BASE_URL ||
    `http://127.0.0.1:${process.env.PORT || '3000'}`;
  let trips = [];
  let message;
  let status = 200;

  try {
    const response = await fetch(new URL('/api/trips', apiBase), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    // fetch resolves for HTTP errors; check the status before using the body.
    if (!response.ok) throw new Error(`Trip API returned HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Trip API did not return an array');
    trips = data.map(trip => ({ ...trip, description: sanitizeHtml(trip.description, {
      allowedTags: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li'], allowedAttributes: {}
    }) }));
    if (trips.length === 0) message = 'No trips are currently available.';
  } catch (error) {
    console.error(`Travel lookup failed: ${error.message}`);
    status = 502;
    message = 'Travel information is temporarily unavailable. Please try again later.';
  }

  return res.status(status).render('travel', {
    title: 'Travlr Getaways | Travel',
    activeTravel: true,
    trips,
    message
  });
};

module.exports = { travel };
