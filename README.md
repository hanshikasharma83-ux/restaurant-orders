# Restaurant Orders

A small system that replaces paper tickets in a restaurant. A manager keeps the menu up to date. Waiters place orders and follow them from the table to the kitchen and back. Everyone can see which orders have been waiting too long.

- **Live application:** https://restaurant-orders-3l53.onrender.com
- **Demo accounts:** the login page has buttons that fill them in.

| Role | Email | Password |
|------|-------|----------|
| Manager | manager@demo.com | Manager@123 |
| Waiter | waiter1@demo.com | Waiter@123 |
| Waiter | waiter2@demo.com | Waiter@123 |

The app runs on a free plan. If nobody has opened it for a while, the first request can take up to a minute.

## What it does

- Manager and waiter accounts, with permissions checked on the server.
- A menu with prices, availability, and archiving of items.
- Orders with lines, special instructions, and a total worked out on the server.
- A fixed order lifecycle (placed, accepted, preparing, ready, served), cancelling, and voiding a line with a reason.
- Several waiters on one order.
- An orders list with search, filters, sorting and pagination.
- Slow-order alerts that can be acknowledged and come back if the order is still not ready.
- A dashboard with headline numbers, a breakdown by status and by waiter, and a 14-day chart.
- A history of every change to an order that cannot be edited or deleted.
- A bulk menu update and a daily CSV export, available through the API.

## Stack

React (Vite) and React Router, Node.js with Express and Mongoose, MongoDB Atlas, hosted on Render as one service that also serves the built React app.

## Run it on your computer

You need Node.js and a MongoDB database (a free Atlas cluster works).

1. In the `server` folder, copy `.env.example` to `.env` and fill in `MONGODB_URI` and `JWT_SECRET`.
2. Install and start the server:

        cd server
        npm install
        npm run dev

3. Fill the database with demo accounts and orders:

        node src/reset-demo.js

4. In a second terminal, install and start the React app:

        cd client
        npm install
        npm run dev

5. Open http://localhost:5173

## Where things are

- `server/src/routes` has the API, `server/src/models` the data, `server/src/utils` the rules (status moves, alerts, dates, CSV).
- `client/src/pages` has one file per screen.
- `docs` has the architecture, schema, plan, decisions, and the AI prompts I used. `docs/assignment-brief.md` is the original assignment. Start with `SUBMISSION.md`.