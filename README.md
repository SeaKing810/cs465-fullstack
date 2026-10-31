# Travlr Getaways - Module Four

CS 465: Full Stack Development I

This iteration adds a MongoDB database connection, a validated Mongoose trip model,
and a repeatable seed script. The existing Express routes, Handlebars views, shared
partials, and static assets from Module Three are preserved.

## Run the project

Use Node.js 22.12 or later and a running local MongoDB server.

```sh
npm ci
npm run seed
npm start
```

Open http://localhost:3000 and http://localhost:3000/travel.
The default database is `mongodb://127.0.0.1:27017/travlr`.
Set `DB_HOST` to a different host and port, or set `MONGODB_URI` to a complete
connection string. Keep credentials in the environment, outside source control.

`npm run seed` replaces the development `trips` collection with the fixtures in
`data/trips.json`. It validates the full input before deleting existing trips.
The dates and prices are fictional examples retained from the course guide.
Do not run the seed command against a database containing records you need to keep.

## Module Four files

| File | Purpose |
| --- | --- |
| `app_server/models/db.js` | Shared Mongoose connection, five-second connection timeout, error events, and graceful shutdown. |
| `app_server/models/travlr.js` | Required trip fields, Date conversion, price validation, and indexes on code and name. |
| `app_server/models/seed.js` | Reads JSON, validates records, replaces the development collection, inserts with Mongoose, and closes the connection. |
| `data/trips.json` | Three complete sample trips, including the five fields introduced in Module Four. |
| `app_server/models/readTrips.js` | Queries MongoDB using Mongoose and returns plain objects that serialize to JSON. |
| `scripts/verify-database.js` | Compares stored data to the seed file, checks BSON field types and indexes, and verifies JSON output. |

The schema contains `code`, `name`, `length`, `start`, `resort`, `perPerson`,
`image`, and `description`. All eight fields are required. `start` is a Date;
other fields are strings, matching the guide. The collection is `travlr.trips`.

The application loads the connection module at startup and waits for the connection
before listening. Database commands report failures and exit with a nonzero status.
SIGINT, SIGTERM, and the nodemon restart signal close the database connection first.

As in the Module Four guide, `/travel` still renders the JSON prototype from Module
Three. Module Five introduces the REST endpoints and connects the customer view to
those endpoints. This submission demonstrates database retrieval now through
`readTrips.js` without changing that course sequence.

## Verify the work

```sh
npm test
npm run verify:db
node app_server/models/readTrips.js
```

The final command writes only the JSON array to standard output; connection
messages use standard error. To save the JSON response:

```sh
node app_server/models/readTrips.js > trips-from-mongodb.json
```

In MongoDB Compass, connect to `mongodb://127.0.0.1:27017/`, expand `travlr`,
and open `trips`. An empty filter should show three documents. Inspect the eight
fields, the Date type on `start`, and the `code_1` and `name_1` indexes.

Evidence and the verification results are included in `evidence/`.

## Course resources

- SNHU, *CS 465 Full Stack Guide*, revised December 31, 2024, Module 4, pages 95-103.
- Holmes, S., & Harber, C. (2019). *Getting MEAN with Mongo, Express, Angular, and Node* (2nd ed.), sections 5.1-5.4. Manning.
- SNHU Module Four video transcripts: *Model*, *Database Operations*, and *Database Load*.
- Mongoose documentation: https://mongoosejs.com/docs/index.html,
  https://mongoosejs.com/docs/connections.html, and https://mongoosejs.com/docs/validation.html.

The connection and shutdown logic uses current promise-based Mongoose methods.
