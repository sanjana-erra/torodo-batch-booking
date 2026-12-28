# Start here: Task 5, Batch Booking with a Fair Waiting List

This is all you need for your certificate. `README.md` describes the full project. It is optional, for those who want to do more.

## Steps

1. **Read the rules.** A sports ground has courses with few places. Open batches.json and read the rules 1 to 6 in batch_rules.md. You may leave out the 24 hours: a free place goes to the next person at once.
2. **Make the tables.** Make tables for courses, people and entries. An entry is "member", "waiting" or "left".
3. **Join.** If there is a free place and nobody waits, the person becomes a member. If not, they wait at the end of the list. One phone number is one person: compare the last ten digits.
4. **No doubles.** Nobody can be in the same course twice. Let the database make sure of it.
5. **Leave.** When a member leaves, the first person in the waiting list becomes a member.
6. **Build two pages.** Parents see the courses, the free places and their place in the list. The office sees all members and who waits since when.
7. **Test many people at once.** Send 20 joins for the last place at the same time with a small script. There must never be more members than places.
8. **Test and explain.** Write five tests for the rules. Add a README with two screenshots.

## What you submit

- One public GitHub link with the code, the five tests, the script and a README

Write this title at the top of your work: **Task 5: Batch Booking with a Fair Waiting List**

Paste one link that opens without signing in into Task 5 on your Torodo dashboard. More links go into the note for your reviewer.

## What your reviewer looks for

- There are never more members than places, also with 20 joins at once.
- The person who waits longest gets the place.
- Five tests pass.
- Both pages work.
