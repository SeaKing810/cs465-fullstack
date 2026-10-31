# Travlr Getaways - Module Three

Sean McKenna | CS 465 | Assignment 3-1 Static HTML to Templates with JSON

The Travel page now renders trip records from `data/trips.json` through an Express controller and a Handlebars loop. It retains the supplied Travlr layout, images, header, footer, and navigation.

## Run

Use Node.js 22 or later. Extract `travlr.zip`, open the `travlr` folder, and run:

```sh
npm ci
npm start
```

Visit `http://localhost:3000/` and `http://localhost:3000/travel`. Stop with Ctrl+C. Set `PORT` if port 3000 is occupied.

## Module Three changes

- `data/trips.json` contains the three supplied trips with `name`, `image`, and `description` fields. Each description begins with the trip name, as required by the guide, so it can be distinguished from the original static page.
- `app_server/controllers/travel.js` reads and parses the JSON with Node's filesystem module and passes `trips` to `res.render`. The path is resolved from the controller's directory, so launch location does not affect data loading.
- `app_server/views/travel.hbs` uses `{{#each trips}}` and the current record's properties instead of three hardcoded list entries. Header and footer remain shared partials.
- The controller loads the small development fixture once when the server starts. Restart after editing JSON. Later modules replace this fixture with MongoDB and the API.

Request flow: `/travel` -> Travel router -> Travel controller -> parsed trip data -> HBS view and shared layout -> HTML response. The browser receives rendered HTML. The JSON fixture supplies the data at this milestone; no database model is needed yet.

The course guide stores paragraph markup in `description`, so the template uses triple braces for this trusted local fixture. Names and image attributes use ordinary escaped expressions. Do not insert untrusted HTML into these descriptions; future administrator input must be validated and sanitized or represented as escaped text.

The original `/travel.html` remains available for comparison. Normal Travel navigation points to `/travel`. Rooms, Meals, News, About, and Contact remain static as allowed by the Module Three guide. The future Angular administration application, authentication, reservations, and database are outside this milestone's implementation.

## Verify

```sh
npm test
```

Seven checks cover the original pages; controller routing and active navigation; shared partials and one complete HTML document; links, CSS, and images; the 404 page; all three JSON trip records and paragraph rendering; and a data-only change that updates a trip and adds a fourth trip in an isolated copy. The last check launches the app from another directory and verifies that no template change is needed.

For a browser check, compare `/travel.html` with `/travel`: each description on the dynamic page begins with its trip name. To experiment, change a description or add a record in `data/trips.json`, restart the server, and refresh `/travel`.

## Sources and version control

- Southern New Hampshire University. *CS 465 Full Stack Guide*, Module 3, pages 89-94, revised December 31, 2024.
- Southern New Hampshire University. *Transcript for Templates* and the supplied Travlr site and wireframe.
- Holmes, S., & Harber, C. (2019). *Getting MEAN with Mongo, Express, Angular, and Node* (2nd ed.), sections 4.1-4.2. Manning.

Original template attribution is retained in the supplied assets. This iteration belongs to the `module3` branch, based on `module2`. The submission ZIP includes the runnable source, JSON, assets, tests, and dependency lockfile. It excludes `.git` and `node_modules`; restore dependencies with `npm ci`.
