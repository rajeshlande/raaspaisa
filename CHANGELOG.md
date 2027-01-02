# Changelog

All notable changes to Raas Paisa are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the app uses [Semantic Versioning](https://semver.org/).

Two versions are tracked separately:

- **App version:** `version` in `package.json`. Shown on the Settings screen under Versions.
- **Schema version:** the `Schema version X.Y.Z.` line in the header of `db/schema.sql`. The app compares it with the `schema_version` table in the database and shows a warning when they differ.

Each release below notes the schema version it needs.

## [Unreleased]

- Accounts: investment accounts have a broker name, with suggestions such as Zerodha and Upstox, and any name can be typed. Schema 0.31.0.
- Accounts: investment accounts can be Demat or Trading accounts, with NSDL or CDSL as the depository and the client ID's last digits. Schema 0.30.0.
- Investments: stock and ETF search asks Yahoo Finance for Indian results, tries a second host, and shows the reason when it fails.
- Investments: one search box for stocks, ETFs and mutual funds fills the new investment form (name, type, symbol or scheme code). Needs the `quotes` Edge Function redeployed.
- Investments: live prices. Mutual funds use the NAV by AMFI scheme code, and stocks and ETFs use a Yahoo symbol, through the `quotes` Edge Function. Prices are cached on each holding, refresh once a day and can be refreshed by hand. Net worth and Reports use the live value. Schema 0.29.0.
- Docs: README shows the app icon as its logo and lists the pinned version of each part of the stack.
- Docs: README rewritten with the current features, setup, project layout, third-party assets and known gaps. Database setup and the schema version history moved to `db/README.md`.
- Account statements: card statements show Billed (owed on the last statement date) and Unbilled (purchases since then), also in the PDF.
- Database: `db/categories.sql` adds the subcategory Silver Jewellery Purchase under Assets & Major Purchases. Category set version 1.1.0 (43 main categories and 482 subcategories). Existing users are not changed.
- Account statements: a new Statements page (linked from Accounts and Credit cards) shows any bank, wallet or card account for a month, a card billing cycle, or chosen dates, with opening and closing balance, money in and out, and each line with its running balance. Export as PDF or CSV.
- Release: Cloudflare Workers Builds deploys each merge to `main`. The steps are in the README, Releasing section.
- Credit cards: Pay bill on each card records a transfer from a bank or wallet account in the same currency. It defaults to the billed amount and counts as a payment on the card.

## [0.3.0] - 2026-12-29

Schema version: **0.28.0**. Run `db/schema.sql` in the Supabase SQL editor before using this release.

- Add transaction: on phones Save is a full-width button above Cancel and Save & Next, and the button labels no longer wrap.
- Sign-in and create-account screens use the new app icon instead of the old wordmark.
- Database: `db/categories.sql`, the default category set for new users (category set version 1.0.0: 43 main categories and 481 subcategories). On a fresh project, run it after `db/schema.sql`. Existing users are not changed.
- Reports: Spending has a toggle for Main categories (the default, subcategories added into their main category) or Subcategories. Exports follow the toggle. Income is unchanged.
- Configuration mobile: subcategory rows keep Edit and Delete on the name line. The bucket tag sits under a long name.
- Configuration mobile: the category table fits phones at 360 and 390 pixels. On phones "+ Sub" is an icon, and names wrap beside the chevron.
- Configuration: on phones, a main category shows its subcategory count and bucket on a line under its name.
- Configuration: the expandable table is rebuilt from open-source shadcn/ui pieces. Each main category has a chevron that opens a detail row with its subcategories (Edit and Delete per item). Closed detail rows are hidden and inert. Expand all / Collapse all and an open count sit above the table. No paid block code is used.
- Configuration: categories use shadcn/ui Table, Badge and Button (components in src/components/shadcn, MIT). Colours map onto the app palette in src/index.css. Adds class-variance-authority, clsx, tailwind-merge and @radix-ui/react-slot; the entry bundle grows about 2 kB gzip.
- Configuration: categories with subcategories have Expand all / Collapse all and an open count above the table. Bucket and subcategory counts are shown as badges.
- Configuration: income and expense categories show as a table (Category, Bucket, Actions). On phones the bucket tag sits under the name. Edit and delete open as a full-width row under the category.
- Configuration: on phones, category names wrap in full instead of being cut off, and the row buttons sit below the name.
- Landing: the header uses the new app icon instead of the old wordmark.
- Reports: the Accounts view leaves out other-currency accounts under "All accounts" (it had let them through). Exports (PDF, XLSX, CSV) write amounts with the Settings default currency code instead of a fixed rupee sign, and state the currency and the investment and excluded-account notes in their header. Report tabs support arrow keys, Home and End.
- Totals: Budgets spending, the Budgets card, Subscriptions monthly and 30-day totals, and Reports only count accounts in the default currency. Subscription payments and Investments use the same rule. Investments have no currency of their own, so they are counted as rupees.
- Dark mode: transfer amounts on Transactions are light blue, so they are readable on the dark background.
- Totals: Dashboard, Net worth, the Accounts totals, the Reports accounts view and the Transactions In / Out figures count only accounts in the default currency. Other accounts keep their own balance, and a note says how many are left out. Totals are not converted.
- Currency: each account has a currency (rupee, US dollar, euro, pound, UAE dirham or Singapore dollar). Account balances and transactions show it. Settings sets the default currency and whether amounts show the symbol or the code. Schema 0.28.0 adds `accounts.currency`; run `db/schema.sql` in Supabase. Totals are not converted between currencies yet.
- Transactions edit: a payment linked to a subscription sets the subscription price when its amount changes. The GST rate stays the same, and the base price is recalculated. A free trial with no price takes the whole amount.
- Performance: a smaller Supabase client (auth and table access only). The first load is about 28 KB smaller. Sessions are kept as before.
- Transactions edit: payment method can be changed on income and expenses. The savings bucket is named "Savings & Investment" everywhere.
- Mobile: the landing header keeps its brand name, Sign in and Create account on one line, and no longer overflows at 360 px wide (the name is hidden below 400 px).
- Budgets: the Needs / Wants / Savings & Investment split is saved on your account (new `budget_splits` table, schema 0.27.0, run `db/schema.sql` in Supabase). Edit the three shares, then Save split; the save is only allowed when they add up to 100%. The split was previously kept only on the device, so a split set before this change is not carried over and the 50 / 30 / 20 default applies until you save one.
- Mobile: Add transaction no longer scrolls sideways when a past note is long. Note suggestions wrap instead of stretching the page.
- Mobile: Transactions rows show the full note and amount, with the date, account and category wrapping below instead of being cut off. Credit cards no longer scroll sideways on phones.
- Deploy: each build has a build id (the commit, marked `-dirty` if uncommitted) shown in Settings and written to `version.json`. `npm run deploy` checks that the live site serves that build and fails if it does not. Stale copies are now visible.
- Updates: a new version shows a prompt ("A new version of Raas Paisa is available") with Update now and Later. The app no longer updates silently. It checks for a new version on load, every hour, and when it comes back to the front. If the database is newer than the app, the Settings message says to update, and the deployed build must be rebuilt from this branch.
- Subscriptions: a free trial can be added with an end date and no price yet. The row shows "Free" and "Free trial until <date>". When the trial ends without a price, it asks for the price. Outside a trial the price must still be above zero. Schema 0.26.0 adds `subscriptions.trial_ends_on` and changes the price rule; run `db/schema.sql` in Supabase.
- Amounts: money coming in is green and money going out is red on Dashboard, Inbox, Rewards points, Contacts balances and the Landing preview. Transfers are blue on Dashboard, matching Transactions.
- Reports, Accounts: accounts are grouped by kind (Bank, Cash, Wallet / UPI, Credit card, Investment, Other), each with a count and subtotal. Bank accounts are grouped again by account type. Exports list accounts in the same kind order.
- Reports: the Accounts view shows each account's bank logo, name and last digits in the first column. Exported reports keep plain text.
- Bank logos everywhere an account is shown: Dashboard recent transactions, Networth, Investments (held in), Subscriptions, Rewards, Reports, Inbox, the Settings default account and the transaction and edit pickers. Account dropdowns are logo pickers, so each option shows the bank logo, last digits and card network. Exported reports keep plain text.
- Banks: HDFC Bank uses the supplied logo (public/banks/hdfc-bank.svg, from the small set) instead of the simple-icons mark.
- Banks: American Express added to the bank list, with its logo (public/banks/american-express.svg, from the supplied large set). American Express cards use the logo on the card, in Accounts and in the network mark. The network badge text is now AMXE.
- Add transaction: the Account, To account and Payment method pickers show logos. Accounts show the bank logo, card network and last digits. Payment methods show their logos (UPI, IMPS, RuPay and others). Each picker is a dropdown that closes when an option is chosen.
- Transactions: a payment method logo is not repeated when the account on the same row already shows that network (for example RuPay). Repeated logos within one payment method name are also removed.
- Payment methods: logos are matched from the name. UPI, IMPS, Digital Rupee, RuPay, Visa, Mastercard, American Express and Cash. A name can show several logos (for example "RuPay Credit Card on UPI"). Shown on the Configuration list and next to the account on Transactions.
- Transactions: the Account column shows each account's bank logo, name, last digits and, for credit cards, the network mark. Transfers show both accounts. Amounts are coloured by type: income green, expense red, transfer blue.
- Credit cards: RuPay cards show the RuPay logo (public/banks/RuPay.svg, Wikimedia Commons, NPCI, public domain) on the card visual, in Accounts and in the card network mark. Other networks are unchanged.
- Accounts: credit cards show their bank logo on the left (network badge only when the bank has no logo). The card network mark (Visa, Mastercard, American Express, or a text badge for RuPay and others) appears just before the last digits.
- Credit cards: the card row shows Owed (current), Unbilled (spend since the last statement), Limit and Billed. Billed is the amount owed on the last statement date, calculated from transactions, so it is correct on statement day without entering it. The entered statement amount is used only when the card has no billing day.
- Credit cards: the first figure on each card row is now Unbilled: expenses since the last statement date. It shows "—" when no billing day is set. Owed stays in the summary at the top of the screen.
- Credit cards: on the add and edit forms, a Has AMC toggle (off means a free card). The AMC fields show only when it is on, placed after the card colour.
- Credit cards: the AMC is entered before GST, with GST at 18% by default (editable). The card shows the total incl. GST. The waiver is all or nothing at the spend target, and the form lists the targets for Amex Membership Rewards, Tata Neu Infinity HDFC, HDFC Millennia and Flipkart Axis. Schema 0.25.0 adds `accounts.amc_gst_percent`; existing AMC amounts keep 0% because they already include GST. Run `db/schema.sql` in Supabase.
- Credit cards: annual maintenance charge (AMC). Enter the AMC (incl. GST), its renewal date, and optionally the spend that waives it. Each card shows the next AMC date, the spend so far in the current cycle against the waiver target, and whether the AMC is waived. Tracked on the card only, not recorded as an expense. Schema 0.24.0 adds `accounts.amc_amount`, `amc_date` and `amc_waiver_spend`; run `db/schema.sql` in Supabase.
- Credit cards: a statistics row shows the number of cards, banks, co-branded cards and shared-limit groups.
- Credit cards: a checkbox on each card, "Share this bank's limit with other cards from the same bank", on by default. Turn it off for a card that has its own limit. Schema 0.23.0 adds `accounts.share_limit`; run `db/schema.sql` in Supabase.
- Credit cards: 15 colours to choose from (was 5). An optional co-brand partner name (for example Amazon Pay or IRCTC) shows on the card. Cards from the same bank share one limit, and their owed amounts are added together. Statement and due dates are calculated from the billing and due days, and the next statement moves on automatically; the manual statement date field is removed. Schema 0.22.0 adds `accounts.cobrand_partner` and widens the colour list; run `db/schema.sql` in Supabase.
- Credit cards on Accounts show the same figures as the Credit cards screen: amount owed and credit limit. Edit opens the Credit cards screen. The Accounts total and the Credit card group count a card as what it owes, never as a credit.
- Accounts: the list is grouped by type (Bank, Cash, Wallet / UPI, Credit card, Investment, Other). Each group shows its count and subtotal. Bank accounts are grouped again by account type (Savings, Current and so on).
- Transactions: each row has an Edit button. The edit panel changes the amount, date, account, category (or the transfer's to account) and note. The type does not change, and refund and subscription links are kept.
- Configuration: the add category form uses the searchable picker for "Goes under", says whether you are adding a main category or a subcategory, and blocks a name that already exists for that kind (the database allows one name per kind).
- Budgets: limits are set per main category only, and include its subcategories. Each main category has Set limit (or Edit and Clear when a limit exists). Clear asks for confirmation and keeps spending tracked. Limits on subcategories are no longer shown.
- Budgets: a Needs, wants and savings card at the top of the screen. Each main expense category can be set to Need, Want or Savings / investment in Configuration. Subcategories use their main category's bucket. The card shows income for the period, and a share of income for each bucket (default 50 / 30 / 20, editable; the shares should add up to 100%). Each bucket shows what has been spent against its target. The shares are saved on this device. Schema 0.21.0 adds `categories.bucket`; run `db/schema.sql` in Supabase.
- Configuration: income and expense categories are shown as nested groups. Each main category with subcategories has an arrow to show or hide them (closed by default) and a count. Adding a subcategory opens its group. The add form stays at the top.
- Add transaction: the Category field is now a search box. Type to filter categories by name or parent name (for example, "food" finds "Food › Groceries"). Choose from the list with the mouse or arrow keys and Enter, and use × to clear. Works the same on phones and desktops.

### Changed

- Banks: the Accounts bank list now includes 79 banks with logos from the supplied SVG set (`public/banks`). Each bank with a logo shows it on account rows and the credit card visual. Banks without a logo keep their icon or letter tile. HDFC, ICICI and HSBC keep their simple-icons brand icon. Maybank is left out because the set has no Malaysian Maybank logo. Empty files in the set are removed; Karur Vysya has no usable logo yet because its file is empty.
- App icon: replaced with the new rupee and chart mark. Used for the home screen icon, browser tab, Apple touch icon, PWA icons and the sidebar.
- Performance: the landing page loads only for signed-out visitors, so signed-in users download less. First page view JavaScript is now at the 200 KB budget (about 196 KiB gzipped).
- Performance: the phone "More" sheet loads the first time it is opened. The first page view ships about 13% less JavaScript again (234.6 KB → 204.5 KB gzipped). Focus returns to the More button when the sheet closes.
- Performance: screens other than the dashboard now load when first opened. The first page view ships about 18% less JavaScript (285.6 KB → 234.6 KB gzipped). See PERF.md.
- Reduced motion is now set once for the whole app, instead of separately on each animated screen.
- Cleanup: removed unused fade-in animation styles left over from the landing page preview.
- Performance: the credit card tilt updates without re-rendering the screen on each mouse move, and the card's will-change hint applies only while the pointer is over it.
- Performance: the sign in / create account panel slide now moves with transforms instead of the left position, and only on desktop widths.
- Sign in and create account: the savings graphic has a rupee sign on its coin.
- App motion: the signed-in shell (sidebar and bottom tabs) now stays on screen between pages. Each page fades and slides in when you open it. The active highlight slides between sidebar items and bottom tabs. Reduced-motion settings turn it off.
- Landing page motion: the hero text fades up in sequence and the dashboard preview slides in. Headings and cards fade up as they scroll into view, with the cards staggered. Feature cards lift slightly on hover. Reduced-motion settings turn it off.
- Sign in and create account now animate: the brand panel slides between the left and right sides (desktop), the copy fades in, and the form fades in. The motion library is used (motion.dev). Reduced-motion settings turn it off. On mobile there is no panel.
- Fixed: the Versions panel asked for schema 0.19.0 while the database was on 0.20.0. The app now expects 0.20.0, the credit card statement and colour change.
- Sign in and create account redesigned: a brand panel with an abstract savings graphic sits on the left for sign in and slides to the right on create account (desktop). On mobile the graphic is removed and the logo sits above the form. Motion is turned off when reduced motion is on.
- Credit cards: each card is drawn as a card (bank logo, network logo, card name, due date) with its limit, last statement amount (the bill) and owed amount. Add a last statement amount, statement date and card colour (blue, teal, violet, rose or graphite). Schema 0.20.0 adds these to accounts. RuPay and other networks show as text. On a mouse, the card tilts and catches a light shine as the pointer moves over it; touch screens and reduced-motion settings keep it flat.
- Side menu: Profile removed from the Account section. Profile is reached from Settings. Settings stays in the menu.
- Accounts screen: a single list with the balance column, an Edit button per account, and a total balance row at the foot. Delete moved into the edit form, behind the same confirmation. Balances are unchanged.
- Contacts redesigned as a people list: filter tabs by relation with counts, a search by name or phone, rows with a status chip (Owes you, You owe, Overdue, Settled) and the balance. Loans, payments and settlements work as before. Delete moved into the expanded row.
- Settings rebuilt as sections with their own sidebar: Profile (name, email, password, sign out), Appearance (Light, Dark, Match system; Density; Reduce motion, all saved on this device), and General (default account, sidebar, categories link, versions). `/profile` now redirects to `/settings/profile`.
- Settings navigation: Profile, Appearance and General are tabs with icons across the top, as in the reference screens. Each screen has a title and a one-line description. Profile fields are stacked in one card with dividers. Theme and density options are unchanged.
- Budgets screen: switch between a month, a calendar year and a custom date range. Each category shows a status: On track, Near limit (90% or more of its limit), Over, or No limit. Filters for At risk, Over and No limit.
- Budget planning: copy last month's limits in one step, and set suggested limits for categories without one. A suggestion is the average monthly spend over the last 3 full months, scaled to the period and rounded up to ₹100.
- Dashboard shows this month's budget warnings: how many categories are over or near their limit, the three most pressing, and a link to Budgets.
- Schema 0.19.0 adds a period, start date and end date to budgets. Existing monthly budgets are updated automatically. Run `db/schema.sql` in Supabase.
- Landing page: section links in the header, a product facts strip, a three-step "How it works", an expanded feature list (cards, lending, subscriptions, investments, exports), a questions section and footer links. Sign-in and register pages get a "Back to home" link, a "Go to sign in" button after registration, and sign-in returns you to the page you were trying to open.
- Reports: seven tabs (Spending, Income, Monthly comparison, Cash flow, Investments, Lending / Borrowing, Accounts), with a month picker and an account filter where they apply. Cash flow shows a cumulative chart and a daily table. Tables become stacked lists on phones. Export the current view as PDF, XLSX or CSV. The PDF embeds the Hind font (SIL Open Font License) so amounts show the rupee sign. The font loads only when a PDF is exported.
- Pull to refresh on touch screens (installed app and mobile browser): pull down from the top of any page to reload it on the same URL. The browser's own pull-to-refresh is turned off on touch screens, so there is one indicator and one reload.
- Net worth shows an Investments section: each active holding with its current value (or amount invested if no value is entered). The summary now reads Assets, Investments and Liabilities, and net worth is Assets plus Investments minus Liabilities. Matured and sold investments are left out.
- Lending / Borrowing footer on all widths: the sum of balances left, the number of loans, a Rows choice (10, 20 or 50), and previous and next page buttons. Phone rows show an initials avatar and a due-date chip, and the amount is coloured by direction.
- Lending / Borrowing on phones: loans are compact rows with the name, due date, status and balance. Tap a row for the direction, given date, repaid total, note and the Add transaction and Settle actions. Rows are grouped under Overdue, Owed to you, You owe and Settled.
- Lending / Borrowing list redesigned: a table on tablet and desktop (contact, direction, given, repaid, balance left, due, status) and stacked rows on phones. Status tabs with counts (All, Owed to you, You owe, Overdue, Settled) replace the Overdue card and the hidden settled list. Ten loans per page with Previous and Next. Add transaction and Settle work as before.
- Lending / Borrowing: each outstanding loan has an Add transaction button (records a repayment) and a Settle button (records the amount received; the rest is written off and the loan closes).
- Bank accounts: an Account type (Savings, Current, Salary, NRE, NRO, Other) and optional last digits (up to 6). Shown on the Accounts screen and in lists, so accounts from the same bank can be told apart.
- Credit cards: optional last digits, shown beside the card name and in lists on other screens together with the network badge (VISA, MC, RuPay, AMEX). Schema 0.18.0 adds `accounts.account_type` and `accounts.last_digits`; run `db/schema.sql` in Supabase.
- Settings Sign-in: the password is a row with a Change password button, and the form opens beneath it.
- Dashboard redesigned: a period dropdown (All dates by default, Month, Date range), a summary strip with net cash flow, income, expenses and transfers, the cash flow chart beside "Where the money went", and recent transactions below. Total balance moves to the header. Calculations are unchanged.

### Added

- Investments page (Phase 1, values entered by hand): stocks, ETFs, REITs, InvITs, mutual funds, SIPs, ELSS, bonds, FDs, RDs, corporate deposits, PPF, NPS, FRSB, SCSS, POMIS, gold, SGBs and other holdings. Each has an amount invested, optional units, current value with an as-of date, rate, monthly amount, start and maturity dates, and an optional account. Totals show invested, current value, gain or loss and holdings maturing within 90 days. Values are never fetched from the internet yet; live prices are planned for a later release.
- Emergency fund card on the Investments page: target of 3, 6 or 12 months of expenses (6 by default). Saved balance counts bank, cash and wallet accounts. Expenses are the average of the last 3 full months, net of refunds. Schema 0.17.0 adds `investments`; run `db/schema.sql` in Supabase.
- Subscriptions page for recurring payments in India: streaming, software, phone and broadband, utilities, insurance premiums, rent and SIPs. Each has a billing cycle (monthly, quarterly, half-yearly or yearly), a price before GST with GST stored separately (an "Add 18% GST" helper), a next renewal date, and an optional account.
- Record a payment: adds an expense for the full amount and moves the renewal date on by one cycle. Suggested matches link an existing expense as a renewal without adding a second one. Matches need the same amount and the name or provider in the note.
- Upcoming renewals (next 30 days) on the Dashboard. Subscription payments are normal expenses, so they count in the existing totals. Schema 0.16.0 adds `subscriptions` and `transactions.subscription_id`. Run `db/schema.sql` in Supabase.
- Credit cards show the bank logo or card network badge, and the add and edit forms take a bank and card network. Logo code is shared with the Accounts screen.
- Bank and card logos on the Accounts screen. Choose a bank (HDFC, ICICI, Axis and HSBC show their brand icon; other Indian banks show a letter tile) and, for credit cards, a card network shown as a text badge (VISA, MC, RuPay, AMEX). Uses the CC0 `simple-icons` set. Schema 0.15.0 adds `bank` and `card_network` to accounts; run `db/schema.sql` in Supabase.
- Refunds, cashback and reward credits: an income entry can point to the purchase it reduces. That purchase shows its net cost on the Dashboard, Reports and Budgets. These credits are not counted as income.
- New income categories for India, added for new and existing users: Refund, Cashback, Bonus, Reward points, Tax refund, GST refund, Insurance claim and Dividend (Interest and Salary are unchanged).
- Rewards page: points balance per card, add points earned, and redeem points as a credit against a purchase.
- Schema 0.14.0: `refund_of_id` on transactions and the `reward_points` table. Run `db/schema.sql` in the Supabase SQL editor.
- Forgot password: a "Forgot password?" link on the sign-in screen opens a page that emails a reset link. The link opens a page to choose a new password. Requires the reset page address to be listed under Redirect URLs in the Supabase Auth settings.
- Pasted bank messages: paste an SMS or email (you copy it yourself; the app does not read your messages). The app reads the amount, type, date, merchant and card ending, then you check it and add it. Available on Add Transaction (Paste a bank message) and on the new Inbox screen.
- Inbox: To review, Imported and Ignored tabs. A draft shows possible matches (same amount, type and date within two days); Link attaches the message to that transaction without changing totals.
- Schema 0.13.0: a `pending_messages` table for pasted messages, visible only to its owner. Run `db/schema.sql` in the Supabase SQL editor before using the Inbox.
- Landing page at `/` for signed-out visitors: a short description of the app, what it does, and Sign in and Create account buttons. Signed-in users still see the dashboard at `/`.
- Add Transaction: notes from past entries as chips, and autocomplete in the Note field. Category chips follow the chosen category.
- Add Transaction: accounts, categories, and payment methods you use most appear first. Usage is counted on this device only, in a per-user PGlite database, and is not sent to Supabase.

- Loading skeletons on the main screens, replacing plain "Loading…" text. Dashboard totals show placeholders until data arrives instead of ₹0. Placeholders stop pulsing for reduced-motion users.

### Changed

- Landing page redesigned: a bolder hero with Sign in and Create account, a dashboard preview with sample data (shown after a short skeleton loading animation that stops for reduced-motion users), a features section, and a closing call to action. Responsive from phone to desktop.
- Dashboard redesigned as an Overview: a stats strip (total balance, net cash flow, income, expenses, transfers, each with its transaction count), a cash flow chart with Cumulative and Daily views, a spending breakdown, and a recent transactions list with account names. The layout was rebuilt from screenshots of another template; the code and data are our own.
- Desktop layout uses the full width of the screen (up to 1600px on very large monitors). On wide screens the Dashboard shows Where the money went and Recent transactions side by side. Phones and tablets keep the single-column layout. Forms such as Add Transaction stay narrow.
- Transactions: filter tabs with counts (All, Income, Expenses, Transfers), a period filter, a table on desktop, totals and pagination at the bottom.
- Budgets: a summary strip (Planned, Spent, Remaining), a month dropdown, All and At risk tabs (at 90% of the limit or more), and budget rows with a progress bar.
- Accounts: one total balance card and a single list of accounts with dividers.
- Reports: a Spending view with a donut chart and legend, and a Monthly comparison view with the income and spending bars. The chart is hand-drawn SVG, so no chart library is added.
- Add Transaction: account, to-account, category, and payment method are dropdown menus instead of chip rows. Type, Date, and the note suggestions stay as they were.
- Add Transaction: the "Save and add another" button is renamed "Save & Next".
- FlyonUI (`flyonui` 2.4.1, MIT) is added as a Tailwind plugin. The app's theme sets its colour and shape variables: a neutral palette with one blue accent, in light and dark. Dashboard totals use FlyonUI stats, sections use cards, spending uses progress bars, and the desktop sidebar uses the FlyonUI menu. No template sample data or logos are used.
- Add Transaction: the close button is replaced by a Cancel button in the button row, which now sits on one line: Cancel, Save & Next, Save.
- Selected chips use a light tint with a border instead of a solid dark fill, so Save stands out.
- Content Security Policy allows WebAssembly (`'wasm-unsafe-eval'`) for PGlite.
- Visual polish: sidebar section titles in sentence case, loading placeholders no longer pulse, headings and figures use weight 500, three text tones instead of six, and chips use the control radius.
- The More sheet uses Base UI's Drawer (`@base-ui/react`): focus stays inside while it is open and returns to More when it closes, Escape and the backdrop close it, page scroll is locked, it slides up and can be swiped down.
- Buttons and chips scale slightly on press. Reduced motion keeps the fades and removes the slide and the press scale.

### Security

- Schema 0.12.0: a transaction, loan, or loan payment can only reference an account, payment method, contact, or loan you own. The database rejects other references on insert and update. Run `db/schema.sql` in the Supabase SQL editor before using this release. Check existing data with the query in `specs/002-security-hardening/tasks.md` (T015).
- Signing out deletes the on-device usage counts for that user. Other users on the same browser are not affected.
- Build tooling: `glob` is pinned to 15.x through `overrides`, which clears the four moderate npm advisories (`glob`, `minimatch`, `workbox-build`, `vite-plugin-pwa`). `vite-plugin-pwa` stays on 2.x.

## [0.2.0] - 2026-12-29

Schema version: **0.11.0**. Run `db/schema.sql` in the Supabase SQL editor before using this release.

### Added

- Versioning. The Settings screen shows the app version, the schema version the app needs, and the schema version in your database, with a status message.
- Dashboard: greeting, total balance, income / spent / net for the chosen period, spending by main category (subcategories roll up), and recent transactions with category names.
- Dashboard period filter: a single month, or a date range.
- Dark mode, with Light, Dark, and System choices in Settings. The choice is saved on the device.
- Sidebar: grouped sections (Overview, Money, Setup, Account), an accent bar on the active item, an animated collapse, and an account footer with avatar, name, and email that links to Profile.
- Mobile tab bar: an active pill on the current tab, and the More tab is highlighted on the pages it contains. Escape closes the More sheet.
- App icon in the sidebar (a white-tile version) and the logo in the README.
- README and `.env.example`.
- Cloudflare deployment files: `wrangler.jsonc` (static assets with single-page-app fallback), security headers in `public/_headers`, and a `deploy` script.

### Changed

- `schema_version` now has row-level security. Signed-in users can read it; anonymous visitors cannot, and only the SQL editor can write to it.
- The dashboard loads all transactions from the earliest date (up to 5,000) rather than the latest 200, so balances and older months are complete.
- The theme script moved to `public/theme-init.js` so the Content Security Policy can block inline scripts.

### Fixed

- Cloudflare deploy failed on `public/_redirects` with an infinite-loop error. The file is removed; the Workers SPA fallback handles routes.
- A production build without Supabase settings produced an app that showed nothing. The build now fails with a clear message.

## [0.1.0] - 2026-12-29

Schema version: **0.10.0**. First version of the new Raas Paisa app.

### Added

- Vite, React 19, TypeScript, Tailwind CSS 4, and Supabase (email sign-in and row-level security) as the base.
- Screens: Dashboard, Transactions, Add transaction (expense, income, transfer), Accounts, Budgets, Credit cards, Net worth, Lending / Borrowing with due dates, settlements, and an overdue view, Contacts, Reports, Configuration (income and expense categories, two levels; payment methods), Settings, Profile.
- Two-level categories, with subcategories that must match their main category's kind.
- Monthly budgets per expense category, with spent, remaining, and over-budget status.
- Transfers between two accounts, excluded from income, expense, and budget totals.
- Installable PWA with icons and offline caching of the app shell.

### Database schema

- 0.1.0 to 0.10.0: accounts, contacts, categories, transactions, loans and repayments, payment methods, credit card fields, budgets, transfers, two-level categories, and hardening (seed functions not callable through the API, no anonymous table access, a budget index).
- The full history is in the README table.
