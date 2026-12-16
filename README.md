# Overdue

**Get paid without the awkward calls.**

Small "boring" businesses (plumbers, HVAC shops, landscapers, suppliers, cleaners) are owed money all the time. Chasing it means awkward calls, so many owners put it off, and late invoices turn into cash they never collect.

Overdue fixes that in about 30 seconds:

1. Export your unpaid invoices as a CSV from QuickBooks, Xero, or Excel.
2. Drop it into the page.
3. Get a ranked list of who to chase first, plus a ready-to-send email for each customer. The tone gets firmer the later the invoice is: friendly heads-up → polite reminder → firm follow-up → final notice.

It also shows the numbers that matter: total owed, past due, cash at risk (45+ days late), and average lateness.

## Why it's built this way

- **No sign-up, no server.** Everything runs in the browser. Customer and invoice data never leaves the page, which matters to owners who won't hand their books to a random SaaS.
- **One file.** `index.html` is the whole app. Open it, or host it anywhere for free (GitHub Pages works).
- **Works with messy exports.** Column names are matched loosely (`Customer`, `Bill To`, `Open Balance`, `Due Date`, ...), and quoted CSV fields are handled.

## Try it

Open `index.html` in a browser and click **Try sample data**, or drop in `sample.csv`.

## Roadmap

- Automatic follow-up schedule with reminders
- Text-message (SMS) reminders and payment links
- Direct QuickBooks / Xero sync
