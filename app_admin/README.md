# Travlr Getaways administration SPA

See the root README for the complete database, Express, Angular, and test setup.
Run `npm ci` here, then `npm start`. The API must be running on port 3000.

`npm run build` creates the production client in `dist/travlr-admin/browser`.
`npm test -- --watch=false --browsers=ChromeHeadless` runs the 24 mocked component and HTTP tests.

The Angular 20 standalone components follow the Module Six listing, card, data-service,
add, and edit structure. `TripFormComponent` shares validation between the add and edit screens.
