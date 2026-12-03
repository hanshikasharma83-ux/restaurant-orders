# Plan

## How I broke the work into sessions

- **Saturday night (28 November):** read the assignment, set up the repository, the database and the first server.
- **Sunday:** login and roles, the menu, and the first versions of the documents.
- **Monday:** orders and their lines, the history of changes, and the status rules.
- **Tuesday:** adding waiters to an order, the orders list with search and filters, slow-order alerts, the bulk menu update and CSV export, the dashboard, and the start of the React app.
- **Wednesday:** the orders list and order detail screens, and fixing a connection problem.
- **Thursday:** deploying, the three remaining screens (alerts, dashboard, menu), and these documents.

## What order I built in, and why

I built the backend first and the screens after, because every rule (who may do what, which status moves are allowed, how totals and alerts are worked out) lives on the server. The screens only show what the server decides, so there was no point drawing them before the rules were fixed.

Inside the backend I started with accounts, roles and the menu, since everything else needs to know who is asking. I built the history of changes before the status rules, so that every change was recorded from the first day and nothing had to be added to old data later. The list, alerts, bulk update and dashboard came last because they only read data that the earlier parts create.

On the last day I deployed before building the remaining screens, so that a working link existed early, and then used the rest of the time on the screens and the documents.

## What I estimated versus what it took

The assignment suggested about 12 hours. It took me about 20. The backend was close to what I expected. The extra time went on the React app, which I had planned as a small part, and on a connection problem between my laptop and the database that cost several hours of the second half of the week.

## What I cut when I ran short

- A screen for the bulk menu update, and a button for the CSV download. Both work through the API but cannot be used from the app.
- A screen for a manager to create and disable staff accounts.
- Automated tests. I tested everything by hand instead.
- A lock on the history table inside the database itself. It is only enforced by the application.