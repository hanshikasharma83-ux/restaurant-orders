# AI prompts

Below are the prompts I used with Claude, in order, grouped by what I was trying to do. For each group I wrote what I asked, what I got, and what I corrected.

## How I used AI

I used Claude (by Anthropic) as a step-by-step guide for this project. It explained the requirements and gave me code in small pieces. I typed or pasted each piece myself, ran it, tested it, and committed it after every step. I also used it to draft the first version of the documents in docs/, which I then read and edited so that they match what I actually built.

## 1. Understanding the assignment

### Prompt

I shared the hiring email and the assignment zip and asked Claude to read every detail, including how to build, commit and upload, and to explain the requirements to me clearly so that I understand them well. Then I asked it to help me work through the project one step at a time.

### What you got

A clear summary of the 10 goals, how the work is assessed, and a roadmap of the steps to follow.

### What I corrected

Claude first built a full backend in one go and gave it to me as a zip. I did not want that, because I would not understand code I had not built myself. I asked it to go one step at a time, with code I copy and paste, and we started again from scratch. I also asked it to re-read the assignment to check the assessment points, the AI policy and the commit rules.

## 2. Planning the work and the 10 goals

### Prompt

I asked how to split the 10 goals over the days I have, in what order to build them, and what to cut if time runs short.

### What you got

A plan that builds the foundation first (accounts, roles, menu), then orders and their rules, then search, alerts, bulk updates and the dashboard, then the interface and deployment. It also advised me to finish fewer goals well rather than all ten badly, and to deploy early so that deployment problems do not appear on the last day.

### What I corrected

Nothing so far. I will record any change to the plan here as it happens.

## 3. Database

### Prompt

I asked which database to use and how to set it up, store the data and connect it to the server.

### What you got

An explanation of the trade-off between MongoDB and a relational database, the steps to create a free Atlas cluster, and the design choices for users and menu items (prices stored in paise, items archived instead of deleted).

### What I corrected

I chose MongoDB because I know the MERN stack. When the Atlas setup defaulted to a paid plan, I stopped and chose the free one. I also chose to keep the generated database user for this demo and to keep its password only in a .env file that git ignores.

## 4. Building the backend

### Prompt

I asked for help building the server, the database connection, login, the manager and waiter roles, and the menu, each as its own step.

### What you got

Code for each part, with an explanation, and commands to test it.

### What I corrected

I ran every test myself, including a wrong password and a waiter trying a manager-only action. Along the way I fixed my own mistakes, such as putting a file in the wrong folder. One test failed because I ran it while the server was restarting, so I waited and ran it again.

## 5. Documents

### Prompt

I asked Claude what to write in decisions.md.

### What you got

A first draft of each document, based on the choices I had made so far.

### What I corrected

I will record here any changes I make to these drafts as the project goes on.