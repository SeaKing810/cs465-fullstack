# Travlr Getaways — Module One

The customer-facing Travlr Getaways mockup is served by Node.js and Express. This is the static website shell for CS 465 Module One. The Express generator's Handlebars configuration, routes, and views are retained for subsequent modules.

## Run locally

Install Node.js LTS (Node 22 or later), then run these commands from the `travlr` folder:

```sh
npm ci
npm start
```

Open **http://localhost:3000/**. Stop the server with **Ctrl+C**. Set the `PORT` environment variable if port 3000 is already in use.

## Project structure

- `app.js`: Express middleware, static-file serving, routes, and error handling.
- `bin/www`: HTTP server startup; port 3000 by default.
- `public/*.html`: the seven supplied customer-facing pages.
- `public/css/style.css`: the mockup stylesheet, at the path used by its HTML.
- `public/images/`: the supplied image assets.
- `routes/` and `views/`: the generated Express routes and Handlebars templates.
- `test/static-site.test.js`: HTTP checks for the pages, assets, links, and missing-page behavior.

The mockup's layout and content are retained. Two home-page links were corrected to point to `travel.html` and `meals.html`, and malformed quotation marks in the Travel page's links were corrected. The generated Handlebars layout also points to `/css/style.css`.

## Verify

```sh
npm test
npm audit
```

The automated checks start a temporary local Express server and verify that every supplied page and asset is returned successfully, local HTML and CSS references resolve, and an unknown page returns HTTP 404. For a visual check, start the app and navigate among Home, Travel, Rooms, Meals, News, About, and Contact.

This module provides static pages. Reservations, account management, a database connection, and the Angular administration site are developed in later modules. Template form controls are part of the supplied mockup.

## Source and submission

The HTML, CSS, and images come from the SNHU-provided `travlr.zip` mockup. Original template attribution is retained. Work for this assignment is tracked on the `module1` branch.

The submission ZIP contains the website source, `package.json`, and `package-lock.json`. Dependencies can be restored with `npm ci`; `node_modules` and Git metadata are excluded from the ZIP.
