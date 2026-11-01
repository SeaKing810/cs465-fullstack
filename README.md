# CS 465 Module Six — Travlr Getaways

The Angular administration SPA lists travel packages and supports adding, editing,
and deleting trips through the Express REST API. MongoDB supplies both the SPA and
the customer-facing Express/Handlebars Travel page. The seed includes the three
course trips and the fourth trip shown in the submission screenshots.

## Run locally

Requirements: Node.js 24 LTS (tested with 24.22.1), npm, and MongoDB running on
127.0.0.1:27017. Node 22.12+ is also within the configured supported range.

From this `travlr` folder:

```bash
npm ci
npm run seed
npm start
```

In a second terminal:

```bash
cd app_admin
npm ci
npm start
```

Open the admin at http://localhost:4200 and the customer site at
http://localhost:3000/travel. Keep both terminals running. The admin uses port 3000
for its API calls. Stop an older course preview if that port is already occupied.
The API binds to the local machine by default.

The default database is `travlr_module6`. Seeding replaces only the trips in the
selected development database; it restores the four submitted packages. Do not
run seeding against a database containing changes you want to keep. To select a
different database, set the `MONGODB_URI` environment variable when seeding and
starting the server. `.env.example` documents the variables; this project reads
process environment variables and does not automatically load `.env` files.

## Module Six structure

| Requirement | Implementation |
| --- | --- |
| Angular TypeScript, HTML, and CSS | `app_admin/src/app` and `src/assets/css/styles.css` |
| Trip listing and reusable card | `trip-listing` and `trip-card` standalone components |
| Trip class and API service | `models/trip.ts`, `services/trip-data.service.ts` |
| Add and update forms | `add-trip`, `edit-trip`, shared `trip-form`; reactive validation |
| Routed editing | `/edit-trip/:tripCode`; refresh and direct links load the selected trip |
| CRUD API and persistence | `app_api/routes/index.js`, `controllers/trips.js`, `models/travlr.js` |
| Functional tests with mock data | `app_admin/src/app/module-six.spec.ts`, `data/trips.ts` |
| Browser and Postman verification | `evidence/module6/verification.txt` and Postman collection |

The module guide uses Angular 17. This implementation uses Angular 20.3 and its
standalone configuration so it works with the installed Node 24 environment.
HttpClient uses Observables, and components receive the API service through
dependency injection. Bootstrap 5.3.8 is installed locally rather than loaded
from a remote CDN. The original public website assets remain intact.

## REST contract

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Successful response |
| --- | --- | --- |
| GET | `/trips` | 200, array of trips |
| GET | `/trips/:tripCode` | 200, one-item array (course guide contract) |
| POST | `/trips` | 201, created trip and Location header |
| PUT | `/trips/:tripCode` | 200, updated trip |
| DELETE | `/trips/:tripCode` | 204, empty body |

POST and PUT require `code`, `name`, `length`, `start`, `resort`, `perPerson`,
`image`, and `description`. Use JSON or form-encoded strings. `start` accepts a
valid YYYY-MM-DD or UTC ISO date. Prices are nonnegative strings such as
`1299.00`, retaining the course schema. `image` is a local filename such as
`reef3.jpg`. To add an image, place it in both public/images and
app_admin/src/assets/images. Duplicate codes return 409, invalid fields return
400, and unknown trips return 404. PUT cannot rename a trip code or create a
missing trip. Descriptions retain basic formatting and remove unsafe markup.

CORS permits the local Angular client on port 4200. Required-field validation,
save-in-progress states, server error messages, and deletion confirmation are
included. Authentication and protected administration routes are the next
module's scope; this preview is intended for local course use.

## Verify

With MongoDB running:

```bash
npm test
npm run verify:db
cd app_admin
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

On macOS, if Chrome is not detected, set `CHROME_BIN` to
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` before the Angular
test command. Backend tests create and remove isolated test databases. They do
not modify the application's trip collection. `verify:db` checks the current
application database against the submitted seed.

Verification on November 1, 2026: 22 backend tests and 24 Angular tests passed.
The production build completed (its default 500 kB initial-bundle warning is
nonfatal; the build remains below the 1 MB error budget). Logs are in
evidence/module6. The Postman collection uses temporary code M6POSTMAN and removes
that test record. Run its requests in order against this local development app.

## Submission images

The three separately submitted images also appear in evidence/module6:

1. `01_Card_Listing_New_Trip.jpg`: fourth trip added at $1,299, March 14, 2027.
2. `02_Edit_Screen.jpg`: the same trip loaded into the edit form.
3. `03_Update_Screen.jpg`: saved name Harbor Reef Escape Plus, $1,499, March 21, 2027.

Files under evidence/module5 and documentation are earlier course checkpoints,
not Module Six submission requirements.

## Reading and resources

- SNHU, CS 465 Full Stack Guide (2024), Module Six, pp. 118–183.
- SNHU Module Six videos/transcripts: Installing Angular; Bootstrap Framework;
  Creating Trip Listing Component; Refactoring Rendering Logic; Trip Data
  Service; Integrating Data Service; Add Trips; Adding Routing; Updating the
  API; Updating Trip Data Service; Edit Trips API; Edit Trips Component; Edit
  Trips Routing and Test.
- Holmes, S., & Harber, C. (2019). *Getting MEAN with Mongo, Express, Angular,
  and Node* (2nd ed.), chapters 8–10. Manning.
- https://angular.dev/tutorials/first-app
- https://angular.dev/reference/versions
- https://angular.dev/guide/testing/components-scenarios
- https://angular.dev/guide/http/testing
- https://getbootstrap.com/docs/5.3/getting-started/introduction/
