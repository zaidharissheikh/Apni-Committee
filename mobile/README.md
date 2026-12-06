# Apni Committee on your phone

When someone asks “Who got last month’s pot?”, you can open **Monthly ledger**, choose the month, and see the winner and payout status. The Booki and the members see the same committee record on iPhone, Android, and the web.

## Joining your committee

If your Booki sent you an invitation, tap the link and sign in or create an account using your email and a four-digit passcode. An ordinary web invitation opens in your phone’s browser. Once you’ve joined, sign in to the mobile app with the same account to find your committee there.

Use **Overview** for a quick look at the current month, **Members** to check everyone’s shares, and **Monthly ledger** to look back through collections and payouts. You’ll need an internet connection to open the book and see updates.

## Running the monthly draw

As the Booki, you can open the draw room on your phone and let the group watch as you reveal the folded chits one by one. The last chit names that month’s winner. As contributions come in, mark them in the ledger. Once everyone has paid and you’ve handed over the pot, confirm the payout so members can see the settled month.

## Trying the mobile build with Expo Go

For someone testing the project on a phone, the Expo app loads the shared Committee website. Start with a working deployment that serves both the website and its API.

1. From this directory, copy `.env.example` to `.env`. Set `EXPO_PUBLIC_WEB_URL` to the HTTPS address you can open in your phone’s browser, using the website root without `/api`.
2. Run the commands below. Connect your phone and computer to the same Wi-Fi and open the QR code with a compatible Expo Go installation. On iPhone, scan with the Camera app.

```sh
npm ci
npm start
```

For local development, use your computer’s reachable network address. Development builds accept HTTP where the phone permits it. Older configurations using `EXPO_PUBLIC_API_URL` also work when that address serves the website and API together.

For a standalone build, set `EXPO_PUBLIC_WEB_URL` in the release build environment. A development or standalone build can open `apnicommittee://join/<token>` invitations directly. The app keeps its own sign-in session, so it may ask you to sign in even if you’ve already used Safari or Chrome. People upgrading from the earlier native client can sign in again with their existing account.

[Back to Apni Committee](../README.md)
