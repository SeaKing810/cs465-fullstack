# Travlr Getaways

**CS 465 · 8-1 Journal: Portfolio Submission**  
Sean McKenna · Southern New Hampshire University

[Run the application](#start-the-application) · [Software design document](https://github.com/SeaKing810/cs465-fullstack/blob/module7/documentation/McKenna_Sean_CS465_Final_Software_Design_Document.docx) · [Testing evidence](https://github.com/SeaKing810/cs465-fullstack/tree/module7/evidence/module7)

## Architecture

A customer browsing trips and an administrator editing one use the same data, but their pages work differently. When a customer opens `/travel`, an Express route calls a JavaScript controller that requests `GET /api/trips`. Handlebars combines the results with a template, header, and footer. The browser receives a complete HTML page. That works well for a visitor who mainly wants to read about the trips.

An administrator might open a trip, change a date, save it, and move straight to the next one. The Angular single-page application (SPA) loads once. Its TypeScript compiles to JavaScript that runs in the browser, where the router switches between components and a data service requests trip records. This avoids repeated page loads, although I had to account for loading states, failed requests, and unsaved edits.

MongoDB fit Travlr because the details we display and edit together belong to one trip. I could store the resort, price, start date, and other fields in one document and retrieve it by its unique trip code. As the original three-field records grew to eight fields, I could extend the document and use a Mongoose schema to validate it. Both sites now read saved changes through the same API.

## Functionality

JavaScript is a programming language. JSON is a text format for exchanging data. A trip’s start date made the difference clear to me. MongoDB stores it as a BSON date, Express sends it in JSON as an ISO string, and the Angular form takes the date portion for the browser’s date field. If I edit only the price, the form keeps the original timestamp. The code makes that decision. The JSON carries the value.

I replaced repeated trip markup with a Handlebars loop and later moved the Angular card layout into `TripCardComponent`. A change to how a price displays now applies to every card. The add and edit screens also share `TripFormComponent`, so they use the same validation rules. One issue I ran into was preserving unsaved values when a parent component changed its busy or error state. Updating the form only when the incoming trip changes keeps an administrator from losing edits after a failed save.

## Testing

I think of the endpoint as the address of a resource and the HTTP method as the action I want to take. `GET /api/trips` lists trips and `POST /api/trips` creates one. At `/api/trips/:tripCode`, GET retrieves one trip, PUT updates it, and DELETE removes it. When I changed Harbor Reef Escape to Harbor Reef Escape Plus, I also changed the price from $1,299 to $1,499 and the start date from March 14 to March 21, 2027. Reopening the edit page confirmed the new values survived a reload.

In my Module Six journal, I asked how to protect both Angular routes and API writes. I ended up testing those responsibilities separately. Angular redirects a signed-out user who opens the add form. Express verifies a signed JSON Web Token on every trip write, even if the request comes directly from Postman. A successful `POST /api/login` supplies the token. For the same trip, I expect a PUT without a valid token to return 401 and leave the data unchanged, an authenticated PUT with a negative price to return 400, and a valid update to return 200. A follow-up GET checks what actually reached MongoDB. Customers can still read trips without signing in.

## Reflection

In my first discussion, I wanted to see how a static travel site could use real data. The part I would show an employer is a test where I edited a temporary trip in Angular, refreshed the customer page, and saw the revised name and description without restarting the server. I can now explain each step between clicking Save and seeing that change.

The AltexSoft Editorial Team (2025) describes how working across a JavaScript stack can make it easier to reuse code and understand what teammates are building. For me, the biggest benefit is knowing where to start when something goes wrong. If the customer page still shows the old name, I can check the PUT response, retrieve the trip by code, and compare the result with the rendered page. That gives me a concrete troubleshooting example for a junior developer interview and a way to demonstrate what I learned about API testing, authentication, and database integration.

## Reference

AltexSoft Editorial Team. (2025, January 9). [*The good and the bad of full stack JavaScript development*](https://www.altexsoft.com/blog/mean-mern-javascript-full-stack/). AltexSoft.

---

## Module Seven application

Completed local MEAN application with an Express/Handlebars customer site,
Angular administration SPA, MongoDB persistence, Passport login, and JWT-protected
trip creation, editing, and deletion. The `module7` branch is the final course
checkpoint. The final Software Design Document is in `documentation`.

## Start the application

Requirements: Node.js 24 (tested with 24.22.1), npm, and MongoDB running locally at
127.0.0.1:27017. Node 22.12+ also matches the configured supported range.

From the extracted `travlr` directory:

```bash
npm ci
npm run setup
npm run seed
npm start
```

In a second terminal:

```bash
cd app_admin
npm ci
npm start
```

Open the admin at http://localhost:4200 and customer site at
http://localhost:3000/travel. Keep both servers running. If an older course
preview occupies a port, stop that preview before starting this one.

`npm run setup` creates a unique signing secret in `.env` and preserves an
existing file. dotenv loads the file when the application starts. The default
database is `travlr_module7`. Seeding replaces the trips collection in that
selected development database with four submitted offerings; it preserves users.
Do not seed a database containing trip changes you want to keep. Set
`MONGODB_URI` in `.env` to use another development database.

## Register a mock administrator and log in

In Postman, send **POST** `http://localhost:3000/api/register`, select
**Body → raw → JSON**, and submit:

```json
{
  "name": "Module Seven Admin",
  "email": "module7@example.test",
  "password": "TravlrModule7Demo!"
}
```

These are synthetic course demonstration credentials, not a real account.
A new user returns 201 and a token. If this account already exists, registration
returns 409; use **POST** `/api/login` with its email and password to get a fresh
token. Then use **Log In** in the Angular site with the same credentials.
Registration requires a name, valid email, and a 12–128 character password.

The guide assumes every registered user is an administrator. This local course
app follows that model. Production use would require controlled enrollment,
explicit roles, HTTPS, login throttling, and a reviewed token storage policy.
Customer booking, checkout, and payment services are future scope.

## Module Seven implementation

| Requirement | Location |
| --- | --- |
| User schema, salted hash, one-hour token | `app_api/models/user.js` |
| Passport local verification | `app_api/config/passport.js` |
| Registration and login API | `app_api/controllers/authentication.js` |
| JWT verification and protected writes | `app_api/middleware/authentication.js`, `routes/index.js` |
| Environment secret | `app_api/config/security.js`, `scripts/setup.js`, `.env.example` |
| Login state and storage | `app_admin/src/app/services/authentication.service.ts`, `storage.ts` |
| Login and navigation | `app_admin/src/app/login`, `navbar` |
| Protected browser routes | `app_admin/src/app/utils/auth.guard.ts` |
| Bearer token interceptor | `app_admin/src/app/utils/jwt.interceptor.ts` |
| Conditional management controls | `trip-listing`, `trip-card` |
| Tests and evidence | `test`, `app_admin/src/app/module-seven.spec.ts`, `evidence/module7` |

Angular 20.3 uses standalone configuration, functional guards, and functional
interceptors to implement the guide's Angular 17 workflow. HttpClient uses
Observables; the login component waits for success before navigating.
The interceptor sends tokens only to the exact API origin and clears the local
session on a protected 401. Client checks improve the interface; Express enforces
access independently.

Passwords use per-user random salts and asynchronous PBKDF2 SHA-512, 210,000
iterations, and 64-byte derived keys. Passwords are never stored in plaintext.
Tokens use HS256, a one-hour expiry, and checked issuer/audience values. Middleware
also verifies that the user still exists. Logout removes the local token; an
already copied token remains usable until expiry, user removal, or secret change.

## REST contract

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Authentication | Success |
| --- | --- | --- | --- |
| GET | `/trips` | Public | 200, array |
| GET | `/trips/:tripCode` | Public | 200, one-item array |
| POST | `/register` | Public | 201, token |
| POST | `/login` | Public | 200, token |
| POST | `/trips` | Bearer token | 201, created record |
| PUT | `/trips/:tripCode` | Bearer token | 200, updated record |
| DELETE | `/trips/:tripCode` | Bearer token | 204, empty body |

Use the returned token in Postman's Authorization → Bearer Token field for trip
writes. POST and PUT require `code`, `name`, `length`, `start`, `resort`,
`perPerson`, `image`, and `description` as strings. Dates accept YYYY-MM-DD or UTC
ISO form. Prices are nonnegative strings such as `1299.00`. Image names refer to
local assets, such as `reef3.jpg`. Add custom images to both `public/images` and
`app_admin/src/assets/images`. The code cannot be changed by PUT.

Invalid fields return 400; absent or invalid authentication returns 401; unknown
trips return 404; duplicate codes or emails return 409. Descriptions allow basic
formatting and remove unsafe markup. CORS permits the local Angular client and
its Authorization header. The API binds to the local machine by default.

## Verify

With MongoDB running, from the project root:

```bash
npm test
npm run verify:db
cd app_admin
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

On macOS, set `CHROME_BIN` to
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` if needed.
Backend tests use isolated temporary databases. `verify:db` compares the current
application trip collection with the four seed records.

On November 1, 2026, all 31 backend tests and all 36 Angular tests passed.
The production build completed with the inherited nonfatal 500 kB initial-bundle
warning; its approximately 586 kB bundle remains below the 1 MB error budget.
Live Postman verified registration and both rejected and successful login. Chrome
verified guarded routing, failed login, successful login, create, edit, customer
site synchronization, delete, and logout. Temporary test trip M7BROWSER was
removed. Evidence and an importable Postman collection are in `evidence/module7`.
Earlier evidence folders record prior course checkpoints.

## Reading and resources

- SNHU, *CS 465 Full Stack Guide* (2024), Module Seven, pp. 184–224.
- Holmes, S., & Harber, C. (2019). *Getting MEAN with Mongo, Express, Angular,
  and Node* (2nd ed.), chapters 11–12. Manning.
- SNHU, *Adding Authentication to Angular SPA* and *Adding a Nav Bar* transcripts.
- https://angular.dev/best-practices/security
- https://angular.dev/guide/http/interceptors
- https://github.com/auth0/node-jsonwebtoken
