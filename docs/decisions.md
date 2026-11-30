# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.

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