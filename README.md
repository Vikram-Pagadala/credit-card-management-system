<p align="center"><img src="logo.svg" width="390" alt="CardAtlas – credit card demo system"></p>

# CardAtlas · Credit Card Management System

A dependency-free, responsive open-source educational demo that illustrates card registry, sample statements, category analytics and simulated entry tracking. It uses fixed sample data. **Not a financial service, credit advice, payment processor, notification service, bank integration or actual account manager.** Never enter real card or financial information.

[Open workspace](https://vikram-pagadala.github.io/credit-card-management-system/) · [Discussions](https://github.com/Vikram-Pagadala/credit-card-management-system/discussions) · [Report a bug](https://github.com/Vikram-Pagadala/credit-card-management-system/issues)

[Feature guide and walkthrough](GUIDE.md) · First visit opens the Quick guide; reopen from the workspace any time.

## Ten implemented workflows

| Workflow | Functional workflow |
|---|---|
| Card registry | Three fixed sample card aliases with placeholder masked endings and limits. No full card numbers or credential input. |
| Limits & utilization | Sample balance across fixed periods, limit difference and percentage; not credit scoring. |
| Statements | Three sample periods: October–December 2026; charges, included fees, simulated entry total, outstanding, and due dates. |
| Transaction register | 15 sample fixed charges, filterable by card, category and search. |
| Due reminders | Local due, overdue, cleared and upcoming statuses against an adjustable example date; sends no notifications and schedules no alarms. |
| Simulated payments | Record a sample entry within validated bounds; changes local statement totals only. No actual money movement or banking details. |
| Recurring flags | Toggle local recurring markers; no subscription cancellation, scheduling or future charging. |
| Fees and points | Fixed sample fee rows, arbitrary illustrative points rule (one point per whole rupee of each non-fee charge), no actual rewards or fee schedule. |
| Reports & CSV | Category totals and synthetic register export with integer-paise columns. |
| Demo history | Filter local setup, simulated entries and recurring flag activity. |

Supporting controls include a dashboard, global period/reference date selection, local persistence, and reset. The original vector brand graphics are local and do not require external services.

## Start locally

Node 20+ for tests and Python 3 for a static server; no npm install needed.

```sh
npm test
npm start
```

Open http://localhost:8000. Serve the files over HTTP because the interface uses local JavaScript modules.

### Explore the workspace

1. Inspect dashboard and three sample cards.
2. Select November 2026 and see overdue sample statements relative to the fixed December 26 demo date.
3. Open Simulated payments and record e.g. 10.01 against a sample outstanding statement. Check balance and history. This only creates a local example record.
4. Browse December 2026 charges, filter by category, flag a recurring entry, and inspect sample fees/points and category reports.
5. Download the synthetic CSV; reload to observe local persistence, or reset the data.

## Calculation model and limitations

All money is represented as integer paise. Statement charges sum sample transactions (including fees), simulated entry amount is subtracted to compute outstanding, and utilization is outstanding across all demo periods divided by the sample limit. Rounded percentages are display values only, not real scoring factors. Sample charge data is fixed; the adjustable reference date is used for due statuses and the simulated entry date, **not** an as-of balance snapshot.

Dates require actual calendar values and a bounded example reference range. Simulated entry amounts must be positive and not greater than the local outstanding; entries are dated on or after the last sample charge for that card/period. Points are arbitrary integers, not actual benefits and not redeemable.

On reload, CardAtlas checks the reference date and replays simulated entries in order. If the saved JSON is malformed or any entry fails validation (for example, a duplicate ID, unknown card, invalid date or overpayment), the entire sample statement state reverts to the original demo records. No partial balance is used and the app does not display the rejected data. Moving the reference date back after a valid entry is allowed.

The browser's localStorage is neither secure, confidential nor authoritative. Entries and history are for demo use, may be altered or cleared, and can be visible on a shared browser. There is no authentication, background scheduling, card integration, actual processing or financial advice.

Tests cover the pure model, storage validation, integer arithmetic, date/entry boundaries, report reconciliation and entry-module wiring with a simulated DOM. Real browser layout and assistive technology remain unverified.

## Contributing

Feedback and feature ideas are welcome via [GitHub Discussions](https://github.com/Vikram-Pagadala/credit-card-management-system/discussions); reproducible bugs go to [Issues](https://github.com/Vikram-Pagadala/credit-card-management-system/issues). See [CONTRIBUTING.md](CONTRIBUTING.md).

**Proposed, not implemented:** additional sample fixtures, automated real-browser accessibility testing and optional synthetic report views. Do not propose bank connection, credential collection, or real money transfer functionality for this educational demo.

MIT © 2026 Vikram Pagadala

## Dashboard analytics

Dashboard charts show selected-period sample recorded entries versus outstanding charges, sample utilization for each card across all periods, and due-status counts against the demo reference date. These are local sample calculations, not credit advice or actual financial balances. The Share ideas on GitHub link opens the repository Discussions page.

## Public workspace access and review planner

Open the project homepage, then click **Fill account details** to populate the shared sample account **admin@cardatlas.com** / **Admin#9999**. Select **Open sample workspace →** to enter (filling does not sign in). This sign-in screen is a browser-only interface, not authorization or private storage. Do not enter real credentials, financial records, or personal information. Use Sign out to return to the homepage.

On the dashboard, open **Review appointments & map** to plan a local review. Choose a topic, date, a half-hour time and online review or an illustrative desk; the workspace rejects a duplicate scheduled slot. Complete or cancel a review, inspect counts and restore example reviews. No real appointment or invitation is created. The map is schematic, not an operating branch or location service.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (integer paise).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


All sample monetary amounts use Indian rupees (INR, ₹) and paise. Existing synthetic numeric values are retained; this is a presentation change, not an exchange-rate conversion. Legacy internal keys ending in `cents` or `Cents` store integer paise and remain compatible. CSV includes `currency` and `amount_paise` in addition to the original columns.


### Filter and export reports

For a custom inclusive date range, choose From date and/or To date in Reports & exports. A custom range spans sample statement periods; clear dates with Reset report dates to return to the active statement period. The preview displays the matching record count and totals. **Download filtered CSV** exports only those rows, retaining INR and paise metadata where applicable. Choose **Print / Save as PDF** to open your browser's print dialog for the report title, range, totals and matching rows; select Save as PDF yourself if available. No data leaves this browser. Empty date filters are open-ended; reversed or invalid dates prevent exports until corrected. On phones and tablets the date inputs wrap and report tables scroll inside their report panel.
