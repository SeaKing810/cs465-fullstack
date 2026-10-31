# Travlr Getaways - Module Two

Sean McKenna | CS 465 | Assignment 2-1 MVC Routing

This iteration refactors the supplied Travlr Getaways website into Express routes, controllers, and Handlebars views. Home and Travel render on the server while retaining the supplied design, images, and content.

## Run

Use Node.js 22 or later. From this folder:

```sh
npm ci
npm start
```

Open `http://localhost:3000/` and `http://localhost:3000/travel`. Stop with Ctrl+C. Set the `PORT` environment variable if another port is needed.

## MVC organization

```text
app.js
app_server/
  controllers/
    main.js
    travel.js
  routes/
    index.js
    travel.js
    users.js
  views/
    index.hbs
    travel.hbs
    error.hbs
    layouts/layout.hbs
    partials/header.hbs
    partials/footer.hbs
bin/www
public/
  css/style.css
  images/
  *.html
test/static-site.test.js
```

For `/travel`, `app.js` mounts `app_server/routes/travel.js`; the router calls the exported `travel` function in `app_server/controllers/travel.js`. The controller passes the page title and navigation state to `res.render('travel', ...)`. Handlebars combines the Travel view, registered header/footer partials, and shared layout into the HTML response. The `/` route follows the same pattern through `main.js` and `index.hbs`.

The guide and video use `travel.js` for the controller described as the traveler controller in the rubric. `app.js` updates the route imports and views path, registers the partials directory, selects the layout in its new folder, and mounts the Travel router. Disabling static directory indexes allows `/` to reach its controller.

Both views use `{{> header }}` and `{{> footer }}`. The layout uses `{{title}}` and `{{{body}}}`; partials use `{{#if}}` to highlight the current page. Travel links use `/travel` throughout the site. Root-relative asset and navigation paths also work from `/travel/`.

The original HTML pages remain available as the Module Two guide demonstrates. Rooms, Meals, News, About, and Contact remain static at this stage. JSON trip data, database models, reservations, authentication, and the Angular administration application belong to later modules.

## Verify

```sh
npm test
```

The five automated checks exercise the seven original HTML pages; controller-rendered Home and Travel pages (including `/travel/`); rendered partials and active navigation; local links, stylesheets, and images; and the Handlebars 404 error response. They also check that generated pages contain one HTML document and no unresolved Handlebars directives.

## Sources and version control

- SNHU, *CS 465 Full Stack Guide*, Module 2, pages 76-88, revised December 31, 2024.
- SNHU, *Controllers and Routes* and *Handlebars* video transcripts.
- Holmes and Harber, *Getting MEAN with Mongo, Express, Angular, and Node*, second edition, section 3.3 and chapter 4.
- [Handlebars guide](https://handlebarsjs.com/guide/) and [partials documentation](https://handlebarsjs.com/guide/partials.html).

The supplied HTML, CSS, and images originate from the course's `travlr.zip`; original template attribution is retained. This work is on the `module2` branch, based on `module1`. The submission archive includes source files and the dependency lockfile; `node_modules` and `.git` are excluded. Restore dependencies with `npm ci`.
