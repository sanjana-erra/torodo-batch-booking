# The API your server must offer

Every request has a JSON body. Every answer is JSON.

| Method and path | Body | Answer |
| --- | --- | --- |
| `POST /api/events` | one line from a month file (`at`, `action`, `batch`, `phone`, and `month` for `pay`) | `{"result": "..."}` |
| `GET /api/batches/:id?at=...` | | members, waiting list and open offers at that time |
| `GET /api/people/:phone/history` | | everything that happened to this person, oldest first |

In test mode (`CLOCK=request`) the server's clock is the `at` value of the request, and time never goes backwards. In normal mode the server uses the real time and ignores `at`.
