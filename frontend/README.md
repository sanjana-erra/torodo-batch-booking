# Batch Booking with a Fair Waiting List

A full-stack batch booking application that allows parents to book coaching batches and join a fair waiting list when a batch is full. It also provides an office dashboard to manage and monitor bookings.

## Features

- View available coaching batches and remaining places.
- Join a batch or automatically enter its waiting list.
- View waiting-list position.
- Leave a booked batch.
- Automatically promote the first waiting person when a member leaves.
- Prevent duplicate bookings.
- Prevent overlapping batch bookings.
- Office dashboard to view members and waiting lists.
- Handle simultaneous booking requests without exceeding batch capacity.

## Technology Stack

**Frontend**
- React.js
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- SQLite
- better-sqlite3

## Project Structure

```text
torodo-full-stack-development-task-5/
│
├── backend/
│   ├── database/
│   │   ├── batches.db
│   │   ├── db.js
│   │   └── schema.sql
│   ├── services/
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── batches.json
├── batch_rules.md
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd torodo-full-stack-development-task-5
```

### 2. Start the Backend

```bash
cd backend
npm install
npm start
```

Backend runs at:

`http://localhost:3000`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Running Tests

From the backend directory:

```bash
npm test
```

### Concurrency Test

Start the backend server first. Then open another terminal inside the backend directory and run:

```bash
node tests/concurrency.js
```

The concurrency test sends 20 simultaneous booking requests for one available place and verifies that only one person becomes a member while the remaining 19 enter the waiting list.

## Screenshots

### Parent Dashboard

![Parent Dashboard](screenshots/parent-dashboard.png)

### Office Dashboard

![Office Dashboard](screenshots/office-dashboard.png)

## Database

The application uses SQLite to store:

- Batches
- People
- Booking entries
- Payment records
- Booking history

Database constraints and transactions help maintain booking consistency and prevent duplicate active bookings.

## Author

Developed as a Full-Stack Development Assignment.