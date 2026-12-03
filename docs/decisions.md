# Decisions

The choices that shaped this codebase, each with what I chose, what I rejected, and why.

## Decision 1

- **Chose:** MongoDB (with Mongoose) as the database, as part of the MERN stack.
- **Rejected:** PostgreSQL.
- **Why:** I already know the MERN stack well, and with about five days and roughly 12 hours of work, speed mattered more than the ideal fit. I know a relational database would be more natural here, because orders, order lines and collaborators are all relationships. I accepted that trade-off on purpose: in MongoDB, more of the rules have to be enforced in the application code instead of the database.

## Decision 2

- **Chose:** Store prices as whole numbers in paise (for example, 99.50 rupees is saved as 9950).
- **Rejected:** Storing prices as decimal numbers in rupees.
- **Why:** Decimal numbers can give small rounding errors (0.1 + 0.2 is not exactly 0.3). In an app that adds up order totals and daily revenue, those errors would slowly make the numbers wrong. Whole numbers avoid that completely.

## Decision 3

- **Chose:** Check the user's role on the server for every request, and load the user from the database each time instead of trusting only what is inside the token.
- **Rejected:** Only hiding manager buttons in the UI, and trusting the role stored in the login token.
- **Why:** Hiding a button does not stop someone from calling the API directly, so the server has to enforce the rules. Loading the user on every request means that if a manager disables an account, that person is blocked immediately, even if their token has not expired. The trade-off is one extra database query per request, which is fine at this size.

## Decision 4

- **Chose:** Archive menu items (hide them) instead of deleting them.
- **Rejected:** Deleting menu items from the database.
- **Why:** Old orders will point to menu items. If an item is deleted, past orders would lose what was sold, and the history would break. Archived items disappear for waiters but stay in the data for managers and for old orders.

## Decision 5

- **Chose:** Store order lines inside the order document, as a list.
- **Rejected:** Keeping the lines in a separate collection and linking them to the order.
- **Why:** A line only ever belongs to one order, and I always need the lines together with the order (to show it, to add up the total, to show it to the waiter). With the lines inside the order, one query returns everything, and adding a line is a single update. The cost is that questions across all lines, such as which item sold the most, need a bit more work. At the size of a restaurant order, that is a good trade.

## Decision 6

- **Chose:** Copy the item name and the price onto each order line at the moment it is added, and calculate totals on the server from those copies.
- **Rejected:** Reading the name and price from the menu each time the order is shown, or trusting a total sent by the browser.
- **Why:** If the manager changes a price, old and open orders must keep what the customer was told. I checked this by changing a price after an order was placed: the line stayed at the old price and the total did not change. Calculating the total on the server also means nobody can send a wrong total from the browser.

## Decision 7

- **Chose:** Allow connections to the database only from my own IP address.
- **Rejected:** Allowing connections from any address.
- **Why:** The database holds real accounts and orders, and a short list of allowed addresses is the cheapest protection that exists. While I built the app on my own laptop, my address was the only one that needed access.
- **Later reversed:** When I deployed to Render, I opened the database to every address (0.0.0.0/0). The free plan on Render has no fixed address, so a list of allowed addresses cannot work for it, and without this change the live app could not reach the database at all. The database is now protected by its password alone, which is long and is only kept in environment variables, never in the repository. I accepted that, because this is demo data. With a paid plan I would use a fixed address, or a private connection between the two services.

## Decision 8

- **Chose:** Keep the database user that Atlas generated for me during setup, with its full administrator role.
- **Rejected:** Creating a second user that can only read and write one database.
- **Why:** It saved time, and the data is demo data. The password is stored only in the .env file on my laptop (which git ignores) and in the Render settings. The cost is that anyone who gets this password could do more than the app needs. For real data I would create the limited user.

## Decision 9

- **Chose:** An order can only move one step forward (placed, accepted, preparing, ready, served), and can only be cancelled while it is placed or accepted. A move that is not allowed is rejected with a message that says why.
- **Rejected:** Letting a manager skip steps or move an order backwards.
- **Why:** The assignment describes a fixed path, and a kitchen cannot un-cook food. Allowing exceptions would also make the history harder to trust. The rules are in one small file, so they are easy to change if the restaurant disagrees.

## Decision 10

- **Chose:** Slow-order alerts are worked out when the list is asked for, from the time the order was placed and when the alert was last acknowledged.
- **Rejected:** A background timer that marks orders as "alerting" and stores that flag.
- **Why:** There is nothing to keep running, and nothing is lost when the server restarts, which happens often on free hosting. The cost is that the check runs on every request for the list, which is fine at this size.

## Decision 11

- **Chose:** "Served today" and the revenue number are read from the history of status changes, and revenue is the value of the orders served that day, without voided lines and without cancelled orders.
- **Rejected:** Adding a "served at" field to the order.
- **Why:** The history already records the exact moment of every status change and cannot be edited, so the dashboard agrees with it by construction, and I did not have to change the order data or fill in old orders. The cost is that the dashboard reads the history table, which will need an index if it grows.

## Decision 12

- **Chose:** Fetch the waiters' names for the orders list with a separate plain query.
- **Rejected:** Using populate, which loads them as part of the same query.
- **Why:** The first version used populate, and for waiters the list failed with a connection error (the story is in docs/ai-prompts.md). The query worked when I removed any one of populate, the numeric sort or the paging, so I removed populate. I do not know the real cause, and I recorded that as the thing I am least happy with.

## Decision 13

- **Chose:** Count a "day" in Indian Standard Time (UTC+5:30), in one small file.
- **Rejected:** Using the server's own clock, which on the host is UTC.
- **Why:** This is a restaurant in India. An order placed at 1 am would otherwise count as the previous day in the dashboard, the date filter and the CSV file.