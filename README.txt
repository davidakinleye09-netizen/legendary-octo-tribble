SIGNAL DESK

This app is a Node.js web server, not a .NET project. Keep its server running
with `npm start` during local testing. `http://localhost:3000` only works on
your own computer; publishing requires a hosting provider.

LOCAL RUN
1. Install Node.js 18 or newer.
2. Open PowerShell in this project folder and run `npm install` once.
3. Run `npm start` and open http://localhost:3000.
4. For local-only testing, the sample login is David / David12345.

PUBLISH TO RENDER
1. Create a GitHub repository for this project and upload the project files.
   Include `render.yaml`; do not upload `node_modules`, `.env` files, or any
   real passwords. The `.gitignore` already excludes local dependencies and
   environment files.
2. Sign in to Render and connect the GitHub account that owns the repository.
3. Select New > Blueprint, choose the repository, and deploy. Render reads
   `render.yaml`, starts the Node server, and generates a private production
   password. The production username is David.
4. Use the public `onrender.com` URL shown for the deployed web service, not
   `localhost`. The free service may sleep while idle and take a short time to
   wake up.

If a host shows 404, confirm that the Node web service finished deploying and
that you opened its service URL. The app's `/health` endpoint returns `ok`.
Market data comes from Binance and Yahoo Finance. This educational dashboard is
not financial advice.

ENVIRONMENT VARIABLES

The server uses these environment variables:

- NODE_ENV — Set to `production` on Render. Do not set it to `production` for
  local testing unless you also provide both login variables below.
- APP_USERNAME — Login username. On Render, set a private username. The local
  development default is `David`.
- APP_PASSWORD — Login password. On Render, set a strong unique password. The
  local development default is `David12345`; never use this password publicly.

For a local PowerShell session, set variables temporarily with:

  $env:NODE_ENV="development"
  $env:APP_USERNAME="David"
  $env:APP_PASSWORD="YourPrivateLocalPassword"
  npm start

For Render:
1. Open the service in the Render dashboard.
2. Open Environment.
3. Add NODE_ENV with the value `production`.
4. Add APP_USERNAME with the username users will enter.
5. Add APP_PASSWORD with a strong password stored only in Render.
6. Save changes and deploy. Do not add passwords to GitHub or `render.yaml`.

render.yaml configures `NODE_ENV` and `APP_USERNAME` and asks Render to generate
`APP_PASSWORD`. If you prefer to enter a password manually, replace the
`generateValue: true` entry for APP_PASSWORD in Render's environment settings.

SIGNAL ALERTS
Sign in, tap "Enable signal alerts" and allow notifications. Tap the button to
send a test, then close the app; it arrives after about 15 seconds. Alerts cover
15m, 1h, 4h and 1d and reach you with the app closed. The server must be running.

- iPhone (iOS 16.4+): in Safari use Share > Add to Home Screen, open the app
  from that icon, then enable alerts.
- Push keys: run `npx web-push generate-vapid-keys` once and set
  VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (mailto:you@domain)
  in Render's Environment page.
- Render free sleeps when idle. Have an uptime monitor request /health every
  10 minutes, or use a paid instance.
- Devices are saved in subscriptions.json. Render's free disk is erased on
  restart, so open the app once afterwards, or use a persistent disk and set
  DATA_DIR to it.
- Never upload .vapid.json or subscriptions.json to GitHub.

STRATEGY FILTER
A strategy qualifies only if it made money after estimated fees in both the older
and newer part of the history, over enough trades. This lowers false "proven"
labels but cannot predict the next trade. Run `npm run report` to see which
strategies pass on real data.
