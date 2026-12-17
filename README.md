# Travlr Getaways

**CS 465 · 8-1 Journal: Portfolio Submission**  
Sean McKenna · Southern New Hampshire University

[**Open the final application and README**](https://github.com/SeaKing810/cs465-fullstack/tree/module7#readme) · [Software design document](https://github.com/SeaKing810/cs465-fullstack/blob/module7/documentation/McKenna_Sean_CS465_Final_Software_Design_Document.docx) · [Testing evidence](https://github.com/SeaKing810/cs465-fullstack/tree/module7/evidence/module7)

The `module7` branch contains the completed Travlr Getaways application. The customer site uses Express and Handlebars, and the Angular administration site manages trips through the same API and MongoDB database. The earlier module branches preserve each stage of development.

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
