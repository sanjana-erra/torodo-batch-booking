# Coaching batches: the owner's rules

1. Each batch has a fixed number of places. A person who joins a batch with a free place, and nobody waiting, becomes a **member** at once. Otherwise they go to the end of the **waiting list**.
2. A person is one phone number. `+91 98765 43210`, `098765 43210` and `98765-43210` are the same person (use the last ten digits).
3. Nobody can be in the same batch twice (`already_in`). Nobody can be in two batches that overlap on any day, whether as a member, waiting or holding an offer (`time_clash`). A batch that starts exactly when another ends does not overlap.
4. When a place becomes free, it is **offered** to the first person waiting. An offer holds the place for exactly **24 hours**. An accept before that moment makes them a member. At that moment or later the answer is `no_offer`.
5. When an offer ends, the person leaves the list, and the place is offered to the next person at that same moment.
6. A member can leave at any time. So can a person who is waiting or holds an offer. Any place that becomes free is offered at once.
7. Fees are for a calendar month. At **00:00 on the 8th**, every member who has not paid for that month is removed, except people who became members on or after the 1st of that month. Their places are offered at that moment.
8. Paying twice for the same month in the same batch is refused (`already_paid`). Only members can pay (`not_member`).
9. If the fee check and the end of an offer fall on the same moment, the fee check is first. Then offers end. Then free places are offered, batch by batch in the order of batches.json.
10. All times are Indian time. The owner must be able to see, for any person, what happened and when.

Results: `member`, `waiting_N` (N is the place in the list), `already_in`, `time_clash`, `no_offer`, `left`, `not_in`, `paid`, `already_paid`, `not_member`.
