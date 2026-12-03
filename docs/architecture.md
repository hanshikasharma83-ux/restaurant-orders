# Architecture

## The moving pieces and how they talk

There are three pieces.

- **The React app** runs in the browser. It shows the screens and sends requests. It does not make any decision about what is allowed.
- **The Express server** is the only thing that talks to the database. It checks who is asking, applies every rule, and answers with JSON.
- **MongoDB Atlas** stores the data: users, menu items, orders (with their lines inside) and the history of changes.

The browser talks to the server with ordinary HTTP requests to paths that start with /api. Every request carries a login token in a header. The server talks to the database through Mongoose.

## Where each piece runs

The server and the React app run together as one web service on Render. The React app is built into static files, and the same Express server serves them, so the whole app lives at one address. The database runs on MongoDB Atlas. In development, the React app runs on its own on port 5173 and passes /api requests to the server on port 5000.

## The path of one action, end to end

Example: a waiter presses "Move to preparing" on an order.

1. The button calls a small function that sends a POST request to /api/orders/:id/status with the new status, and adds the login token.
2. The server checks the token and loads the user from the database, so a disabled account is stopped at once.
3. It loads the order and checks that this user is the primary waiter, a collaborator, or a manager.
4. It checks the move against the status rules. If the move is not allowed, it answers with a message that says why.
5. It changes the status with one update that only succeeds if the status is still what it was a moment ago, so two people pressing at the same time cannot both win.
6. It adds a row to the history with who changed what and when.
7. The screen reloads the order and its history from the server and shows them.

## What I decided not to build

- **Live updates.** The alert count in the navigation is asked for again every 30 seconds. Pushing changes to the browser would be nicer, but it needs more moving parts for little gain here.
- **A background timer for alerts.** Alerts are worked out when they are asked for, so nothing has to keep running and a restart cannot lose them.
- **A separate host for the React app.** One service is simpler to deploy and avoids cross-site request problems.
- **A kitchen role and payments.** They were not asked for.
- **Automated tests, and screens for the bulk menu update, the CSV download and staff accounts.** I ran out of time.