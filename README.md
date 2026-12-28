# Tutorly

Find a tutor online or nearby, agree on a price in chat, and book a one-hour lesson. Tutorly uses React, Vite, Tailwind, Express, Socket.IO, MongoDB, Firebase Authentication, Leaflet and Jitsi.

## Try it locally

Install Node.js 24 and open a terminal in the repository root. On Windows PowerShell you can use `npm.cmd` in place of `npm`.

```sh
npm run setup
npm run preview
```

Open [Tutorly](http://localhost:4000). The first preview downloads a MongoDB binary. The preview uses a temporary replica set, binds to localhost, and inserts six sample tutors. Stopping it discards demo data.

1. Choose **Demo login** and open Ananya Rao's profile. Choose **Message & Negotiate** and make a future offer.
2. Open [Login](http://localhost:4000/login) in a private window and choose **Try tutor account**. This opens Ananya's shared preview account.
3. Open the offer on the dashboard and accept it. Try a time change or cancellation. Demo sessions expire after two hours. Keep real personal data out of this shared preview.

## Features

- Filter by subject, fee, teaching mode and city. Drop a pin to search by radius using a MongoDB geospatial index. Save tutors from search or profile pages.
- Create a tutor profile, publish weekly availability and choose a public teaching location. Account photos are resized in the browser and stored as small JPEGs.
- Exchange messages, offers and map pins in private conversations. In-app updates arrive over authenticated sockets.
- Acceptances use a MongoDB transaction and a unique tutor/date/time index. Rescheduling requires the other participant's approval. Either participant can cancel before class.
- Join a Jitsi room or open directions from a confirmed booking. Students can leave one public review after a lesson ends.
- Administrators can moderate accounts, mark tutor profiles verified, cancel upcoming lessons and inspect booking counts and test revenue.
- Optional Razorpay test checkout uses server-created orders, signature verification and provider-side capture checks. Payment history and tutor totals are for testing only.

## Connect real accounts

Use a MongoDB replica set with transactions, such as [MongoDB Atlas](https://www.mongodb.com/docs/atlas/driver-connection/). Create a database user scoped to read/write access for the tutorly database, then allow your machine's current IP address.

On a fresh checkout, copy the templates once. Skip any file you already have.

```powershell
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
```

1. In server/.env set MONGODB_URI to the Atlas address ending in /tutorly. Leave the literal placeholder <db_password> in that URI and put the database password inside quotes in MONGODB_PASSWORD. The backend encodes it. A complete URI with a correctly encoded password also works.
2. Register a [Firebase web app](https://firebase.google.com/docs/web/setup), enable Email/Password and Google in Authentication, and add localhost to authorized domains. Copy apiKey, authDomain, projectId and appId into the four VITE_FIREBASE fields in client/.env.
3. Copy the same projectId into FIREBASE_PROJECT_ID in server/.env. The backend uses [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens) with an explicit project ID. Keep private keys and database credentials out of the client and source control.
4. Leave VITE_API_URL blank for the single-service build. Stop preview with Ctrl+C, run the commands below, then open http://localhost:4000.

```sh
npm run build
npm start
```

For hot reload, run `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals. Open http://localhost:5173. The development client defaults to the API on port 4000. Set CLIENT_URL to the exact browser origin when running separate services.

Use separate browser profiles to register a student and a tutor. Save the tutor's teaching profile before searching. Set SEED_ON_START=false for real data. For a dedicated test database use `npm run seed --prefix server` to add sample profiles. Seed accounts cannot log in outside preview.

## Administrator and payment configuration

After registering an account, find its UID in Firebase Authentication. Set ADMIN_UIDS on the server to a comma-separated list of trusted Firebase UIDs. Restart the server, then sign in again. No user can grant this permission through registration. Verification is a manual designation. Review identity outside the app before granting it. Admin lists show the newest 200 accounts and bookings.

For optional [Razorpay test checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server. Only rzp_test_ keys are enabled. Configure automatic capture. If checkout closes before confirmation, use **Check payment status** on the booking. Cancelled lessons are excluded from earnings. There are no live charges, payouts or automatic refunds.

## Publish and deploy

1. Create an empty private GitHub repository. From the project root, replace YOUR_USERNAME below and run the commands once.

```sh
git remote add origin https://github.com/YOUR_USERNAME/tutorly.git
git push -u origin main
```

2. Create a Render Blueprint from the repository using [render.yaml](render.yaml). Review the plan and any costs before deploying. The service builds the frontend and serves React routes, the API and sockets on one origin. Use a single instance. The health path is /health.
3. In Render's private environment settings provide a complete encoded MONGODB_URI and the four VITE_FIREBASE values. Alternatively use the password placeholder and set MONGODB_PASSWORD separately. Render passes the web project ID to the backend too. The build command is `npm run build:deploy` and the start command is `npm start`.
4. Allow the service's outbound IP ranges in Atlas. Add the deployed hostname to Firebase Authentication authorized domains. For a custom domain, set CLIENT_URL to its exact HTTPS origin and add the hostname in Firebase. Rebuild after changing VITE settings.
5. Verify /health returns OK, /api/demo returns enabled false and both login providers work. Confirm a booking from two accounts, reload it, and test camera and microphone permissions before inviting users.

## Tests

```sh
npm run build
npm test
npm run test:browser
```

Integration tests run against an isolated MongoDB replica set with mocked Firebase verification and Razorpay responses. Browser tests launch a separate temporary preview on port 4408 and use Microsoft Edge locally or Chrome in CI. GitHub Actions runs these checks on pushes and pull requests.

## Operating limits

Fees are in whole INR, times are India Standard Time and sessions start on the hour. Availability is advisory. Public searches return up to 100 results and profile pages show up to 20 recent reviews. Tutor pins and reviews are public. Avoid publishing home addresses. Public Jitsi rooms may require moderator sign-in. Room links should stay private. Validate provider terms, privacy requirements, backup and recovery, and third-party capacity before public launch.
