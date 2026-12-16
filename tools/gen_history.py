"""Generate a synthetic but realistic invoice history for a small B2B supplier.

Each customer has a hidden "payment habit" (how late they usually pay), and
lateness also rises for big invoices, year-end months and long credit terms.
The model in predict.html never sees these hidden values; it has to learn
them from the paid history, which is the point of the demo.

Usage: python3 tools/gen_history.py > sample-history.csv
"""
import csv, math, random, sys
from datetime import date, timedelta

random.seed(7)
TODAY = date(2026, 12, 17)
NAMES = [
    "Sharma Castings", "Patel Hardware", "Kumar & Sons Plumbing", "Metro HVAC",
    "Delta Fabricators", "Green Leaf Landscaping", "Sunrise Bakery", "Blue Ridge Cleaning",
    "Apex Auto Parts", "Shree Ganesh Traders", "Om Engineering Works", "Vikas Pumps",
    "Global Valves", "Rathi Steel", "Northstar Builders", "Jain Electricals",
    "Coastal Marine Supply", "Bharat Forgings", "Prime Packaging", "Lotus Interiors",
]

customers = []
for n in NAMES:
    customers.append({
        "name": n,
        "habit": random.gauss(0, 1),           # hidden: >0 pays late
        "size": math.exp(random.gauss(10.5, 0.8)),  # typical invoice in INR
        "terms": random.choice([15, 30, 30, 45, 60]),
        "drift": random.choice([0, 0, 0, 1.2, -0.8]),
    })

w = csv.writer(sys.stdout)
w.writerow(["customer", "invoice", "amount", "issue_date", "due_date", "paid_date"])
inv = 5000
start = date(2025, 1, 1)
for c in customers:
    d = start + timedelta(days=random.randint(0, 30))
    while d < TODAY:
        inv += 1
        amount = round(c["size"] * math.exp(random.gauss(0, 0.5)), -2)
        due = d + timedelta(days=c["terms"])
        big = math.log(amount / c["size"])          # bigger than usual -> later
        yearend = 1 if d.month in (2, 3) else 0     # Indian FY-end crunch
        drift = c["drift"] * (d - start).days / 365            # some customers get worse over time
        z = 0.7 * c["habit"] + drift + 1.4 * big + 0.9 * yearend + c["terms"] / 60 - 1.0 + random.gauss(0, 0.5)
        delay = max(-5, round(z * 18 + random.gauss(0, 6)))   # days after due
        paid = due + timedelta(days=delay)
        w.writerow([c["name"], f"INV-{inv}", f"{amount:.0f}", d.isoformat(), due.isoformat(),
                    paid.isoformat() if paid <= TODAY else ""])
        d += timedelta(days=max(5, int(random.expovariate(1 / 25))))
