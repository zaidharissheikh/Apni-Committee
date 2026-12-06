# Apni Committee

*Thori bachat. Bari khushiyan.*

A committee is a way for people to save together. Everyone contributes an agreed amount each month, and everyone gets a turn receiving the pot. Apni Committee gives the group one shared record of whose turn it was, who has paid, and what is still due.

If you?re the **Booki**, you can put away the paper register, invite your members, and record each collection and payout. If you?re a **member**, you can open the ledger yourself when you want to check a contribution or see who received last month?s pot. Money changes hands outside the app. The ledger keeps the group?s account of it.

## Getting started with your group

- **Starting a committee?** Create an account, choose the monthly amount per share, and enter each person?s shares. Someone with two shares contributes twice each month and gets two turns over the session.
- **Already saving together?** Start with the original month and enter the winners for the months you?ve fully settled. Your next draw picks up where your group left off.
- **Received an invitation?** Open the Booki?s link and sign in or create an account. Your committee and its monthly ledger will appear.
- **Want to try it first?** Create a fictional demo from your account to walk through a draw before entering your group?s records.

The same committee is accessible on the web and from the [mobile app](mobile/README.md).

## Committee rules

- Each share creates one monthly contribution, one chit, and one eventual payout. Session duration equals total shares, including multiple shares owned by one member.
- The organizer selects the Booki and optionally gives the first payout to one of the Booki's shares.
- Draws use Node's cryptographic random generator and Fisher–Yates shuffle. The final entry wins. The full order is saved before animation and cannot be rerolled.
- The draw room starts with folded, anonymous chits. Shuffle mixes them, then each press opens exactly one chit. Nothing advances automatically; the last chit has its own reveal. Reduced-motion settings remove movement while preserving manual pacing. Reveal progress is saved in this browser so refreshing resumes the same saved draw.
- Winners keep contributing for the rest of the session. A winning share is removed from future pools; other shares belonging to that member remain eligible.
- Collections can be marked and undone only in the current unsettled month. A payout requires a winner and all contributions. Confirmed months are locked.
- CSV export includes every month's member obligations, collection status, winner, and payout status.
- The committee toolbar includes **Delete committee**. Type the exact committee name in the confirmation dialog to permanently remove that session and all its records. Other committees remain intact. Only the account that created the committee can delete it.

## Bring an existing committee online

During creation, set the original starting month and enable **This committee has already started**. Enter the number of completed months and select each month's winner, in order. A member can appear again only while they have unused shares. If the Booki-first option is enabled, the first imported winner is the selected Booki.

Confirm that all imported months were fully collected and paid out. These months are marked as imported, settled, and locked; the app continues at the first remaining month. Optional actual payout dates are validated. When a date is unknown, the history says **Imported settled month** rather than presenting the import date as the actual payout date. Future months cannot be imported.

## Accounts, invitations and permissions

- Sign up or sign in with an email and a four-digit passcode. Leading zeroes are supported. Accounts are unique by normalized email; passcodes use salted scrypt hashes.
- Sessions last 30 days and use HttpOnly, SameSite=Lax cookies. Session tokens and invite tokens are stored as hashes. Sign out removes the server-side session.
- Login and registration share persistent account and IP attempt limits (5 per account and 30 per IP in 15 minutes). Successful authentication clears the account bucket. Limits survive restarts.
- The creator account has Booki controls. The Booki selection in setup identifies the member/share eligible for the first payout; it does not transfer account administration.
- The API returns only committees the signed-in account created or joined. Draws, collections, payouts, manual member additions, share assignments, invitations, exports in the UI, and deletion belong to the creator. Members see the overview, members, ledger and payout history. API writes check permissions independently of the UI.
- **Invite members → Someone new** lets the Booki choose 1–12 entries. Opening the link assigns those entries automatically, adds the same number of chits and months, and updates the committee end month and pot. Existing signed-in users join automatically; otherwise the link survives sign-in or signup. Each new-person link is single-use. Reopening it from the same account never duplicates membership or charges. Creating another new-person link keeps previously sent links valid.
- Alternatively, select a manually added member in the invitation dialog. Their link connects one account to the existing member and shares, preserving the ledger. These links are bearer invitations: send them directly to the intended person. They are not email-address verified.
- Links expire after seven days. Creating another link for the same existing member replaces that member’s previous link. **Revoke all invite links** stops new joins without removing existing members.
- Use **Members → Add member** for manual additions or assign 1–12 entries to a zero-entry member at any time, including after draws and payouts. Each new entry adds one month, up to 120 total entries. Existing saved winners, draw orders, original payment records and payout dates are preserved.
- When entries are added after settled months, the new member owes their contributions for each earlier settled month. Matching extra payouts go to those months’ original winners, so their pots also reach the new total. **Monthly ledger → New entries. Poora hisaab.** records collection and payout separately. A transfer can be confirmed only after its corresponding catch-up contribution is collected; a contribution cannot be undone after the transfer is confirmed. New draws and regular payouts wait until all catch-up balances are settled. Current unsettled months include the new member’s normal contributions. Everyone keeps contributing through the extended session, including previous winners.
- CSV exports include catch-up collections, original transfers, total transfers and outstanding extra payouts.
- Active pages refresh committee details every 20 seconds and when the browser regains focus. They pause background refresh during mutations and modal forms.
- Controls, tabs, dialogs, dropdowns and feedback have small animations. Dropdowns support arrows, Home/End, typing, Enter, Escape, and click-away. Reduced-motion preferences disable movement throughout the app.

Email is currently an account identifier, not a verified mailbox. Email delivery, verification and forgotten-passcode recovery are not connected. This is a convenience login with baseline protection; a four-digit passcode has limited entropy. Authentication implementation references: [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## Running a local copy

Install Node.js 24, then run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The development command starts both the web interface and the API. For a production-style local run, stop the development process, run `npm run build`, then `npm start` and open http://127.0.0.1:3001. Run `npm test` for the automated checks. For hosting, follow the [deployment guide](DEPLOYMENT.md).

## Browser verification

```sh
node tests/browser-flow.mjs
```

Build first. This test requires Google Chrome at its usual Windows path, or `CHROME_PATH` pointing to your Chromium executable. It starts an in-process HTTP server with a temporary SQLite database, creates a test account, tests setup and the paced ceremony through the browser, and removes only its temporary database. It does not modify your committee records.

## Storage and existing records

Locally, records persist in **data/committee.sqlite**, including users, hashed sessions, committee ownership, memberships, invitations and login attempt limits. Invite entry allocations and single-use claims live in the separate invite_options table. Committee mutations run in SQLite transactions. Back up this directory using a SQLite-aware backup or while the server is stopped; include WAL files if present. COMMITTEE_DATA_DIR overrides its location. Keep it on persistent storage when hosting; this implementation targets one Node service with a shared local SQLite volume.

On first startup, the app copies the previous data/committees.json into SQLite without modifying the JSON source. Invalid legacy data stops startup. The migration runs once, so deleted committees cannot reappear from the old JSON file.

Legacy records have no known account owner. They stay private and unassigned until the local operator explicitly assigns them. They are never given to the first person who signs up. To restore your existing committees:

1. Start the app and create your own account.
2. From this project directory, run the following with that account's email:

```sh
npm run claim-legacy -- your@email.com
```

3. Refresh the app. This assigns only unowned legacy committees; it does not reassign other users' committees. Run it only for the intended original organizer's account.

## Vercel + Neon

Follow [the complete deployment guide](DEPLOYMENT.md) for project setup, database connection, migrations, importing existing accounts and records, deployment, and verification. Hosted storage uses Neon Postgres through the server-only DATABASE_URL (or legacy POSTGRES_URL). The Vercel API never falls back to local SQLite. Browser sessions and invite links are regenerated after migration; existing account passcodes and committee ownership are preserved.

## Other Node hosting

Local development binds to 127.0.0.1. To make invitation links usable on other devices, host this same app behind HTTPS with persistent SQLite storage. Configure these environment variables in your host:

| Variable | Purpose |
| --- | --- |
| HOST | Set to 0.0.0.0 when the host requires an externally bound listener. |
| PORT | HTTP port, default 3001. |
| APP_ORIGIN | Exact browser origin, for example https://committee.example.com. API origin checks use this value. |
| NODE_ENV | Set to production to require Secure session cookies over HTTPS. |
| COOKIE_SECURE | Optional true to require Secure cookies independently of NODE_ENV. |
| TRUST_PROXY | Optional trusted proxy IP/subnet or Express preset such as loopback. Configure only your host's actual proxies so rate limits use visitor IPs. Forwarded headers are untrusted by default. |
| COMMITTEE_DATA_DIR | Absolute directory on persistent storage. |

Build with npm run build and launch with npm start. The app creates invitation links using the origin open in the browser. A localhost link only works on that computer. HTTPS termination may be handled by your host's reverse proxy. This change does not publish or configure a hosting service.

## Verification in restricted environments

If a workspace blocks Node child processes, the test suite can run in one process:

```sh
node --test --test-isolation=none tests/*.test.js
```

The browser flow accepts CHROME_DEBUG_URL to connect to an already running Chromium debugging endpoint instead of launching a new browser. Browser verification still requires a permitted Chromium runtime. The standard Vite build requires permission to launch its esbuild service.
