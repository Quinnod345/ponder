# Greenfield Library code review scorecard

Scores use the code lens scale from 1 (broken) to 5 (exemplary). The [review report](report.md) records evidence and recommendations for the findings.

| File | Correctness | Error handling | Boundary conditions | State and concurrency | Resource lifecycle | Maintainability |
| --- | --- | --- | --- | --- | --- | --- |
| `server/app.js` | 1 | 2 | 2 | 2 | 3 | 4 |
| `server/config.js` | 4 | 3 | 4 | 4 | 4 | 4 |
| `server/db.js` | 4 | 2 | 4 | 3 | 2 | 3 |
| `server/middleware/auth.js` | 1 | 3 | 4 | 4 | 4 | 4 |
| `server/middleware/errors.js` | 4 | 4 | 3 | 4 | 4 | 4 |
| `server/middleware/rate-limit.js` | 3 | 2 | 3 | 2 | 2 | 4 |
| `server/routes/admin.js` | 4 | 4 | 4 | 4 | 4 | 3 |
| `server/routes/books.js` | 1 | 4 | 4 | 4 | 4 | 4 |
| `server/routes/branches.js` | 1 | 4 | 3 | 4 | 4 | 4 |
| `server/routes/events.js` | 1 | 4 | 3 | 2 | 4 | 4 |
| `server/routes/health.js` | 4 | 4 | 3 | 4 | 4 | 4 |
| `server/routes/holds.js` | 1 | 4 | 3 | 2 | 4 | 4 |
| `server/routes/loans.js` | 1 | 4 | 2 | 2 | 4 | 4 |
| `server/routes/members.js` | 3 | 2 | 2 | 4 | 4 | 4 |
| `server/services/availability.js` | 1 | 4 | 3 | 4 | 4 | 4 |
| `server/services/catalog-import.js` | 3 | 2 | 2 | 3 | 4 | 4 |
| `server/services/fines.js` | 1 | 4 | 3 | 4 | 4 | 4 |
| `server/services/notify.js` | 1 | 2 | 2 | 2 | 2 | 3 |
| `server/services/search.js` | 1 | 4 | 3 | 4 | 4 | 4 |
| `server/util/dates.js` | 4 | 4 | 4 | 4 | 4 | 4 |
| `server/util/ids.js` | 3 | 4 | 3 | 4 | 4 | 4 |
| `server/util/log.js` | 4 | 4 | 3 | 4 | 3 | 4 |
| `server/util/money.js` | 4 | 4 | 4 | 4 | 4 | 4 |
| `server/util/strings.js` | 3 | 4 | 3 | 4 | 4 | 4 |
| `server/util/validate.js` | 1 | 4 | 2 | 4 | 4 | 4 |
| `ui/account.html` | 4 | 4 | 4 | 4 | 4 | 4 |
| `ui/account.js` | 1 | 2 | 3 | 3 | 3 | 4 |
| `ui/admin.html` | 1 | 4 | 4 | 4 | 4 | 4 |
| `ui/admin.js` | 3 | 2 | 3 | 3 | 3 | 4 |
| `ui/book.html` | 1 | 4 | 4 | 4 | 4 | 4 |
| `ui/book.js` | 3 | 2 | 3 | 3 | 3 | 4 |
| `ui/components/footer.js` | 3 | 4 | 4 | 4 | 4 | 4 |
| `ui/components/header.js` | 4 | 4 | 4 | 4 | 4 | 4 |
| `ui/events.html` | 4 | 4 | 4 | 4 | 4 | 4 |
| `ui/events.js` | 3 | 2 | 3 | 3 | 3 | 4 |
| `ui/index.html` | 4 | 4 | 4 | 4 | 4 | 4 |
| `ui/modal.js` | 1 | 4 | 3 | 2 | 2 | 4 |
| `ui/search.html` | 1 | 4 | 4 | 4 | 4 | 4 |
| `ui/search.js` | 3 | 2 | 2 | 2 | 3 | 4 |
| `ui/styles.css` | 1 | 4 | 4 | 4 | 4 | 4 |
| `package.json` | 3 | 4 | 3 | 4 | 4 | 3 |
