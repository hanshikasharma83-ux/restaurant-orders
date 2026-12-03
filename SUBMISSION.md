# Submission

## Links

- **GitHub repository:** https://github.com/hanshikasharma83-ux/restaurant-orders
- **Live application:** https://restaurant-orders-3l53.onrender.com

## Notes for the reviewer

- **The host sleeps when idle.** The app runs on the free plan of Render. If nobody has opened it for a while, the first request can take up to a minute. After that it is fast.
- **The demo data is created by a script** (`server/src/reset-demo.js`). The order times in it are set by the script on purpose: some orders are placed on earlier days, so the 14-day chart has bars, and a few are open right now so the slow-order alerts have something to show. They are not real events from a real restaurant.
- **Slow-order alerts.** An order raises an alert after 15 minutes without reaching Ready, and an acknowledged alert comes back after 10 minutes. Both numbers can be changed with the environment variables `SLOW_ORDER_MINUTES` and `ALERT_REPEAT_MINUTES`. Because the demo orders keep getting older, more of them will show up in Alerts as time passes. Running the reset script again puts the data back in its starting state.
- **The database accepts connections from any address.** MongoDB Atlas is open to all IP addresses, because the free hosting does not have a fixed address. The database is protected by its password only. I explain this in docs/decisions.md.
- The first file to read after this one is docs/decisions.md.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Manager | manager@demo.com | Manager@123 |
| Waiter | waiter1@demo.com | Waiter@123 |
| Waiter | waiter2@demo.com | Waiter@123 |

On the login page, the three buttons under "Demo accounts" fill these in.

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React (Vite) with React Router, plain CSS | I know React, and Vite starts fast. No UI library, so I could keep every screen small and know what it does. |
| Backend | Node.js with Express and Mongoose | I know this stack well. All the rules (roles, status moves, totals, alerts) live here, not in the browser. |
| Database | MongoDB Atlas (free tier) | Part of the MERN stack I already know. A managed database also means I did not have to run one myself. |
| Hosting | Render (one web service) | The server also serves the built React app, so the whole app is at one address with no extra setup for cross-site requests. |

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Login with email and password. Manager and waiter roles are checked on the server for every request. Only a manager can create staff accounts (through the API; there is no screen for it). |
| 2 | Orders | Done | A waiter creates an order for a table. Orders can be archived and restored, and are never deleted. |
| 3 | Order lines | Done | Item, quantity and instructions. The price is copied onto the line when it is added, and the total is calculated on the server. |
| 4 | Order lifecycle | Done | Placed, accepted, preparing, ready, served, one step at a time. Cancel is only possible while placed or accepted. A move that is not allowed is rejected with the reason. Lines can be voided with a reason. |
| 5 | Waiters on an order | Done | A primary waiter, plus other waiters who can update the order. Only the primary waiter or a manager can change who is on an order. |
| 6 | Finding orders | Done | Search by table, filters (status, waiter, date), sorting and pagination, all in the database query. |
| 7 | Bulk menu update and CSV export | Partial | Both work through the API and I tested them there: the bulk update gives a result for every item, and the CSV has the day's orders. There is no screen for either one, so they cannot be used from the app. |
| 8 | Dashboard | Done | Four headline numbers, orders by status and by waiter, and a chart of orders served per day for 14 days. The chart is drawn with plain CSS bars. |
| 9 | History you cannot rewrite | Done, with a limit | Every status change, line change, note and team change is recorded and shown in order. The app has no way to edit or delete a history row, and the model rejects it. A person with direct access to the database could still change it. |
| 10 | Slow-order alerts | Done | Alerts are worked out when the list is asked for, so no timer runs in the background. The count shows in the navigation and refreshes every 30 seconds. |

## How much time did you actually spend?

About 20 hours in total, spread over six days (28 November to 3 December). Most of it went on the backend and its tests, then the screens, then deploying and the documents. A good part was lost to a connection problem between my laptop and the database, which is described in docs/ai-prompts.md.

## What would you do next, with another 12 hours?

- Add automated tests for the status rules, the totals and the permissions. Right now I tested everything by hand.
- Add the two missing screens: bulk menu update and the CSV download button.
- Lock the history table in the database itself, with a database user that can only insert, so even direct access cannot change it.
- Add indexes for the order list and the dashboard queries, and measure them.
- Limit login attempts, and let a manager create and disable staff accounts from a screen.

## What are you least happy with in this codebase, and why?

The orders list. For waiters it failed in a way I did not fully understand: the query worked when I removed either the name lookup, the numeric sort or the paging, but not with all three together. I fixed it by looking up the waiter names with a separate plain query, but I do not know the real cause, and a fix I cannot explain is a risk. I would also like automated tests, because I only have hand-run checks, so a change in one place could break another without me noticing.