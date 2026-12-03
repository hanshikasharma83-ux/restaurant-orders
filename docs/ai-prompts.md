# AI prompts

Below are the prompts I used with Claude, in order, grouped by what I was trying to do. For each group I wrote what I asked, what I got, and what I corrected.

## How I used AI

## How I used AI

I used Claude (by Anthropic) as a guide while building this project. It helped me with the implementation by explaining the requirements and suggesting code in small pieces.I asked Claude to explain how each piece worked, so I understood what I was adding to the project. I typed or pasted each piece, ran it, tested it, and committed it after every step. I also used Claude to draft the first version of the documents in docs/, which I then read and edited so that they match what I actually built.

## 1. Understanding the assignment

### Prompt

I shared the hiring email and the assignment zip with Claude and asked it to go through all the details, including the build, commit and upload instructions, and explain the requirements clearly so that I could understand them before starting.

### What I got

A clear summary of the 10 goals, how the work is assessed, and a rough roadmap of the work ahead, which I used to plan my own approach.

### What I corrected

Claude's first response was a complete backend delivered as a zip. I decided not to use it, because I wanted to understand each part of the project instead of receiving it ready-made. I changed the approach: I asked it to work in small pieces that I could read, run and test one at a time, and we restarted from scratch. I also asked it to re-read the assignment to verify the assessment criteria, the AI policy and the commit rules.

## 2. Planning the work and the 10 goals

### Prompt

I asked how to split the 10 goals over the days I have, in what order to build them, and what to cut if time runs short.

### What I got

A plan that builds the foundation first (accounts, roles, menu), then orders and their rules, then search, alerts, bulk updates and the dashboard, then the interface and deployment. It also advised me to finish fewer goals well rather than all ten badly, and to deploy early so that deployment problems do not appear on the last day.

### What I corrected

The plan changed in three ways. The frontend took much longer than I had planned, so the screens ran into Wednesday and Thursday. A connection problem between my laptop and the database cost several hours. Because of both, I deployed on the last day instead of on Wednesday, and I cut some work: the screens for the bulk menu update and the CSV download (both only work through the API), a screen to create staff accounts, and automated tests. I wrote the same things in docs/plan.md.

## 3. Database

### Prompt

I asked which database to use and how to set it up, store the data and connect it to the server.

### What I got

An explanation of the trade-off between MongoDB and a relational database, the steps to create a free Atlas cluster, and the design choices for users and menu items (prices stored in paise, items archived instead of deleted).

### What I corrected

I chose MongoDB because I know the MERN stack. When the Atlas setup defaulted to a paid plan, I stopped and chose the free one. I also chose to keep the generated database user for this demo and to keep its password only in a .env file that git ignores.

## 4. Building the backend

### Prompt

I asked for help building the server, the database connection, login, the manager and waiter roles, and the menu, each as its own step.

### What I got

Code for each part, with an explanation, and commands to test it.

### What I corrected

I ran every test myself, including a wrong password and a waiter trying a manager-only action. Along the way I fixed my own mistakes, such as putting a file in the wrong folder. One test failed because I ran it while the server was restarting, so I waited and ran it again.

## 5. Documents

### Prompt

I asked Claude what to write in decisions.md.

### What I got

A first draft of each document, based on the choices I had made so far.

### What I corrected

The templates came with instructions at the top of each file. I removed them and kept only my answers. I also wrote the reversed decision (the database access change) only after it had really happened, and not before, so the file shows what actually took place.


## 6. Orders, status rules and history (Goals 2, 3, 4 and 9)

### Prompt

I asked for the orders and their lines, then the history of changes, then the status rules, one step at a time, with a test after each.

### What I got

The models and routes for each part, and commands to test every rule: skipping a step, going back, cancelling too late, voiding a line without a reason, and changing an order after it is served.

### What I corrected

I decided to build the history before the status rules, so that every change was recorded from the start. When I created two of the new files I left them empty, so the server stopped with "recordEvent is not a function". I found it by looking at the server log, then at the files, pasted the code in, and ran the tests again.

## 7. The orders list that failed for waiters (the output that was wrong)

### Prompt

I asked for one list of orders with search, filters, sorting and pagination, all done in the database query, where a waiter only sees their own orders.

### What I got

A list that worked for the manager. For a waiter it answered with "Something went wrong on the server", and the server log showed a connection error (ECONNRESET).

### What I corrected

Claude's first two explanations were wrong. First it blamed my internet connection. Then it blamed the waiter's query. I did not accept either one without a test. I called the same list eight times as the manager (eight successes) and eight times as a waiter (eight failures), so it was not random. Then I ran a throwaway script with five versions of the query, three times each. The query worked when I removed any one of the name lookup (populate), the numeric sort or the paging, but not with all three together. I replaced populate with a separate plain query for the names, tested again, and deleted the script. I still do not know the real cause.

## 8. The React screens (Goals 1 to 10 as screens)

### Prompt

I asked for the login page, the navigation with the alert count, the orders list, the order page, and then the alerts, dashboard and menu pages.

### What I got

The files for each screen, one at a time, with a list of things to check in the browser.

### What I corrected

At first the page was blank. I asked for the browser console and the terminal output, and replaced the file that wires the pages together with the complete version. Later I saw login requests fail with 502 errors when my laptop lost its connection to the database. I learned to read the server log first, instead of changing code.

## 9. Deploying and the demo data

### Prompt

I asked how to put the whole app on one free address, and for a script that fills the database with a clean set of demo orders spread over several days.

### What I got

The settings for one web service on Render that builds the React app and serves it from the server, and a script that creates demo orders with times set on purpose, so the chart and the alerts have something to show.

### What I corrected

Opening the database to every address was a decision I had refused earlier. I changed it because the free hosting has no fixed address, and I recorded it as a reversed decision in docs/decisions.md.