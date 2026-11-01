# Travlr Getaways — Module Five

CS 465 Full Stack Development I | Sean McKenna

The customer Travel page now obtains live MongoDB trip data through an Express REST API. API routes, controllers, and Mongoose models are separated under `app_api`; the MVC controller uses Node's native `fetch` and renders the JSON response through Handlebars.

## Install and run

Use Node.js 22 or later and a running local MongoDB server.

```sh
npm ci
npm run seed
npm start
```

Open http://localhost:3000/travel. The default database is `mongodb://127.0.0.1:27017/travlr`. Set `MONGODB_URI` for a different connection, or `DB_HOST` for a host and port. `PORT` changes the web-server port. `API_BASE_URL` can override the server-side API origin; otherwise it uses the same port on 127.0.0.1. Keep credentials outside source control.

`npm run seed` validates `data/trips.json` and then REPLACES the development `trips` collection. Use only a disposable development database. The three fictional course records preserve the guide's dates, images, descriptions, and field types.

## API endpoints

| Method | URL | Result |
| --- | --- | --- |
| GET | `/api/trips` | 200 with an array of all trips, or `[]` when empty. |
| GET | `/api/trips/:tripCode` | 200 with a matching-trip array; 404 if no record matches; 400 for a malformed code. |

Both endpoints query Mongoose with `find().exec()` and return JSON. Database errors return 500 with a generic message. Unknown API paths return JSON 404. Unsupported methods return 405 with `Allow: GET, HEAD, OPTIONS`; OPTIONS returns 204 and Express handles HEAD as GET without a body. This Module Five stage does not implement administrative writes or authentication.

The MVC Travel controller checks the HTTP status and JSON-array shape, uses a 15-second timeout, and renders a friendly 502 page when its API request fails. An empty successful collection produces a no-trips message. No request-time trip data is read from `trips.json`. Seed descriptions contain trusted course HTML and use Handlebars triple braces; sanitize descriptions before accepting untrusted edits in a later stage.

## Project organization

- `app_api/models/`: Mongoose connection, trip schema, seed utility, and data reader.
- `app_api/controllers/trips.js`: collection and trip-code database queries.
- `app_api/routes/index.js`: API methods, URLs, and JSON route errors.
- `app_server/controllers/travel.js`: fetches the shared API for the customer page.
- `app_server/views/travel.hbs`: loops through API results and links trip images to their individual API records.
- `data/trips.json`: all eight required fields for the three sample trips.
- `postman/CS465_Module5.postman_collection.json`: repeatable collection, individual-trip, and error checks.
- `evidence/module5/`: actual Postman screenshots and automated test output.

## Verification

```sh
npm test
npm run verify:db
npm run trips:json
```

`npm test` passed 15 tests on November 1, 2026. Integration tests use isolated temporary MongoDB databases and clean them up. They exercise all trips, individual records, invalid/missing codes, unknown routes, unsupported methods, live database changes reflected in HTML, empty results, API failure handling, and database-error JSON. Other checks cover schema validation, public routes, shared navigation, and assets. MongoDB must be running for these tests.

Actual Postman checks confirmed GET `/api/trips` → 200, GET `/api/trips/GALR210214` → 200, GET `/api/trips/NOTFOUND` → 404, and GET `/api/trips/INVALID%21` → 400. The importable collection includes additional checks for all three sample codes. The saved screenshots are cropped only to the request and response area, with the pointer outside the capture.

## Course resources

- Southern New Hampshire University. (2024, December 31). *CS 465 Full Stack Guide*, Module 5, pages 104–117.
- Holmes, S., & Harber, C. (2019). *Getting MEAN with Mongo, Express, Angular, and Node* (2nd ed.), chapters 6–7. Manning.
- SNHU Module Five transcripts: *API Test*, *Refactoring the Website for APIs*, *Initial API*, *Expanding API*, and *APIs With Handlebars*.
- MDN Web Docs. *Using the Fetch API*. https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch

The guide's native-fetch workflow is used in place of the textbook's older request package, and Mongoose queries use the installed version's promise-based API.
