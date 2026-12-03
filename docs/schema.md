# Schema

The database is MongoDB, so these are collections, not tables.

## Collections and fields

**users**: name (text), email (text, lower case, unique), passwordHash (text), role (manager or waiter), active (true or false), createdAt, updatedAt.

**menuitems**: name (text), priceMinor (whole number, the price in paise), isAvailable (true or false), archived (true or false), createdAt, updatedAt.

**orders**: tableNumber (text), status (placed, accepted, preparing, ready, served or cancelled), primaryWaiter (a user), collaborators (a list of users), archived (true or false), alertAcknowledgedAt (a date or empty), alertAcknowledgedBy (a user), lines (a list, see below), createdAt, updatedAt.

Each **line** inside an order: menuItem (a menu item), itemName (text), unitPriceMinor (whole number), quantity (whole number, at least 1), instructions (text), addedAt (date), voided (true or false), voidReason (text), voidedAt (date), voidedBy (a user).

**orderevents** (the history): order (an order), type (for example status_changed or line_added), actor (a user), actorName (text), details (a small object whose content depends on the type), createdAt. It has no updatedAt, because a row is never changed.

## Relationships

- One user is the primary waiter of many orders (one to many).
- Orders and waiters are many to many through the collaborators list: an order can have several waiters, and a waiter can be on several orders.
- One order has many lines (one to many). The lines live inside the order.
- One menu item appears on many lines (one to many), by reference.
- One order has many history rows (one to many).

## What the database enforces, and what the application enforces

The database itself enforces very little: the unique index on the user's email, and the unique id of every document. MongoDB has no foreign keys and no check constraints, unless I add schema validation inside the database, which I did not.

Everything else is enforced by my code: the required fields, the allowed values for role and status, the minimum quantity, the price as a whole number, the status rules, the permissions, and the rule that the history cannot be changed. I drew the line there because that is how a MongoDB app is normally built, and because the rules that matter here (who may do what, which move is allowed) depend on more than one field, which a database constraint cannot express anyway. The cost is that someone who writes to the database directly, without my code, is not stopped. For the history table this is the weakest point, and I note it in the submission.

## What I deliberately copied

- **A line keeps a copy of the item name and the price** at the moment it was added, so a later price change never changes an old order.
- **A history row keeps a copy of the person's name**, so the history still reads correctly if a user is renamed or disabled.
- **Lines are stored inside the order** instead of in their own collection, because they are always read together with the order.

## What would break first with 100 times the data

- **The orders list and the dashboard.** The only indexes are the default one and the one on the user's email. Filtering orders by status, date or waiter would scan every order. I would add indexes on those fields.
- **The order total.** It is worked out from the lines every time, and the list loads the lines of every order on the page just to show a total. I would store the total on the order and keep it up to date.
- **Revenue today.** It loads every order served today into memory and adds them up. A database aggregation would be better.
- **The history collection** only grows. Reading one order's history is fast because of the index on the order, but nothing ever archives old rows.