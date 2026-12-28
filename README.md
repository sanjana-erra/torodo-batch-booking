# SportSpace – Batch Booking with a Fair Waiting List

## Project Overview

SportSpace is a sports batch booking system developed as part of the Torodo Full Stack Development Internship – Task 5.

The application manages sports courses, available places, members and waiting lists. When a member leaves a full batch, the first person on the waiting list is automatically promoted.

## Features

- View all six sports batches.
- Check available places.
- Join a sports batch.
- Automatically add people to the waiting list when a batch is full.
- Prevent duplicate bookings.
- Normalize phone numbers using the last ten digits.
- Leave a batch.
- Automatically promote the next waiting person.
- Parent dashboard to view personal booking status.
- Office dashboard to view members and waiting-list entries.

## Technology Stack

- **Frontend:** React.js, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** SQLite, better-sqlite3
- **Testing:** Node.js built-in test runner

## Project Structure

```text
torodo-full-stack-development-task-5/
├── backend/
│   ├── database/
│   ├── services/
│   ├── tests/
│   └── server.js
├── frontend/
│   └── src/
├── batches.json
├── batch_rules.md
└── README.md
```

## How to Run the Project

### Backend

Open a terminal:

```bash
cd backend
npm install
node server.js
```

Backend URL: `http://localhost:3000`

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL displayed in the terminal, usually `http://localhost:5173`.

## Automated Tests

Run the following command from the backend folder:

```bash
node --test tests/booking.test.js
```

### Test Results

All five automated tests passed:

1. First person joins as a member.
2. Full batch puts a person on the waiting list.
3. Phone number uses the last ten digits.
4. Same person cannot join the same batch twice.
5. Next waiting person is promoted when a member leaves.

## Concurrency Test

Run:

```bash
node tests/concurrency.js
```

Twenty simultaneous booking requests were tested for one available place. Exactly one person became a member and nineteen people were placed on the waiting list.

## Screenshots

### Parent Dashboard

![Parent Dashboard](screenshots/parent-dashboard.png)

### Office Dashboard - Part 1

![Office Dashboard Part 1](screenshots/office-dashboard-1.png)

### Office Dashboard - Part 2

![Office Dashboard Part 2](screenshots/office-dashboard-2.png)
## Conclusion

SportSpace provides a simple booking management system with fair waiting-list allocation. It prevents duplicate bookings and automatically promotes waiting members when places become available.