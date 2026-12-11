<!-- rev 26d21abf -->
# Greenfield Library: requirements

## Catalogue and search
1. Search matches titles and authors case-insensitively.
2. Results are paged. `page` starts at 1, and each page holds `size` items (default 20, at most 50).
3. A book's availability counts the copies on the shelf. Copies waiting on the hold shelf for someone else are not available.

## Loans
4. A loan lasts 14 days.
5. A loan can be renewed once, and only before it is due. Overdue loans cannot be renewed.
6. Fines are 25 cents for each full day late, capped at $10.00 per loan. Returning a book a few hours late costs nothing.

## Holds
7. Holds are served first come, first served.

## Staff and safety
8. Only staff can use the admin routes.
9. ISBNs are checked (ISBN-13 check digit) when staff add books.
10. Each client may make at most 60 API requests per minute.
11. Reminder emails go out two days before a loan is due. The reminder job reports how many emails it actually sent.

## Interface
12. Every form control has a visible label.
13. When search results change, the new result count is announced to screen reader users.
14. Every action works with the keyboard alone.
15. Dialogs move focus inside when they open, keep it there while open, and close on Escape.
16. Text meets WCAG AA contrast (at least 4.5:1 for body text).
17. Overdue loans say "Overdue" in words, not only in colour.
18. Data tables use header cells.

## Branches and events
19. Stored branch hours use JavaScript weekday numbers (Sunday is 0). Display the matching weekday name.
20. Upcoming events are ordered from soonest to latest.
<!-- rev 40d4f1da -->
