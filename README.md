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
- **Tiny.** `index.html` (plus the shared `reader.js`) is the whole app. Open it, or host it anywhere for free (GitHub Pages works).
- **Works with messy exports, CSV or Excel (.xlsx).** Column names are matched loosely (`Customer`, `Party's Name`, `Pending Amount`, `Due on`, ...), title rows above the header are skipped (as in Tally exports), and quoted CSV fields are handled. Excel files are unzipped and read in the browser with no libraries (`reader.js`).
- **Indian dates.** `05/12/2026` is read as 5 December, as Tally and Indian Excel write it. `5-Dec-2026`, ISO dates and Excel date numbers work too.
- **Built-in how-to.** Each page has step-by-step export instructions for Tally Prime, Zoho Books, QuickBooks and plain Excel, plus a template.

## Try it

Open `index.html` in a browser and click **Try sample data**, or drop in `sample.csv`.

## Overdue Predict (`predict.html`)

Predicts which open invoices will be paid late (more than 7 days after the due date) before it happens.

- **Trains on your own history, in your browser.** Upload paid and unpaid invoices (customer, invoice, amount, issue date, due date, paid date). A logistic-regression model, written from scratch with no ML libraries, trains on the paid ones and scores the unpaid ones.
- **No peeking at the future.** Every feature is computed only from invoices paid *before* the invoice was issued, just as you'd know it in real life.
- **Signals:** the customer's past average delay and late rate, how much history you have with them, invoice size versus their usual, credit terms, financial year-end (Feb–Mar), and whether they've been getting later recently.
- **Honest evaluation:** a time-based backtest (train on the oldest 75%, test on the newest 25%), reporting AUC, precision of the top-20% riskiest calls, and a baseline of "just use their past late rate."
- **Explains itself:** each prediction shows the top reasons, and the page shows every learned weight.

On the generated sample (`sample-history.csv`, made by `tools/gen_history.py`, 20 synthetic customers, about 550 invoices): **AUC 0.90 vs 0.80 for the baseline**, and 73% of its top-20% riskiest calls were really late, against a 25% base rate. This is synthetic data; real-world results will differ.

## Roadmap

- Read invoices straight from PDFs and photos
- Automatic follow-up schedule with reminders
- Text-message (SMS) reminders and payment links
- Direct QuickBooks / Xero sync
