# Toidispy Session Copier

A small Chrome extension (Manifest V3) that hands your own toidispy login session to the WeLast dashboard, so you don't have to dig through DevTools for the cookies.

Two ways to use it:

- **From the dashboard:** in Market > Ad Research > Connect, click **Connect with the extension**. If this browser is not logged in to toidispy, the extension opens the toidispy login in a new tab; log in there yourself. The extension waits for the login, takes the session and the access token the toidispy page just received, closes the tab, goes back to the dashboard and signs this browser out of toidispy. The dashboard saves the session.
- **Copy and paste:** click the extension icon, then **Copy session**, and paste it wherever it is needed.

The extension has no server and makes no network requests. It only reads the toidispy cookies of the browser it is installed in, and the access token of the login tab it opened itself.

You always log in yourself: the extension never stores your password, never fills the login form and never touches the Cloudflare check. It only waits until the login cookie appears (up to 3 minutes) and until the token stops changing for 1.5 s.

## The access token after a login

Right after a login the toidispy page asks for an access token itself, and toidispy refuses another token request for a while (HTTP 409 "You are requesting a new token too quickly"). So when the extension opened the login tab, it also reads `localStorage.accessToken` of `https://app.toidispy.com` in that tab (for up to 5 s) and hands it over as `accessToken`, so the dashboard does not have to ask toidispy for a token at once. Only a token that is still valid for more than a minute is handed over. When the browser was already logged in, or the token can't be read, `accessToken` is `null`.

## What it hands over

The cookies `user_id` and `refresh_token_<n>` of `toidispy.com`, as one line:

```
user_id=1234; refresh_token_1=...
```

`refresh_token_1` is required; without it the extension says the browser is not logged in.

## Sign out after handing over (on by default)

toidispy renews the refresh token each time its page refreshes the login. If this browser keeps using toidispy after the session was handed over, the browser and the dashboard share one token, and the first one to renew it breaks the other.

So after handing the session over, the extension deletes the toidispy session cookies (`user_id`, `token`, `refresh_token_<n>`) from this browser. Close any toidispy tab too. In the popup you can uncheck **Sign this browser out of toidispy after copying**; the dashboard request always signs out.

## Install (Load unpacked)

1. Clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the repo folder (the one with `manifest.json`).
5. Pin the extension from the puzzle icon in the toolbar.

To update: pull the repo, then click the reload icon on the extension card.

The `key` in `manifest.json` fixes the extension ID to `gliheilnifodmiikfdkajdhfgncaeehn` on every machine; the dashboard calls the extension by this ID. Publishing to the Chrome Web Store gives the extension a different ID, and the dashboard constant `SESSION_EXTENSION_ID` must then be updated.

## Who can ask for the session

Only pages listed in `externally_connectable` (and checked again in `ALLOWED_ORIGINS`, `src/constants.js`):

- `https://data.welast.vn`
- `https://dash.staging.welast.vn`
- `http://localhost:5001`

Any other site gets `FORBIDDEN`. Change both lists together if the dashboard moves.

## Message protocol

The page calls `chrome.runtime.sendMessage('<extension id>', message, callback)`.

| Message | Answer |
|---|---|
| `{ type: 'PING' }` | `{ ok: true, version }` |
| `{ type: 'GET_SESSION' }` | `{ ok: true, session, accessToken, userId, expiresAt, signedOut: true }`, and the browser is signed out of toidispy. When the browser is not logged in, a login tab opens first and the answer comes after the login (up to 3 minutes). `accessToken` is set only after such a login, else `null`. |
| `{ type: 'GET_SESSION', login: false }` | the same, but `NOT_LOGGED_IN` instead of opening a login tab |
| `{ type: 'GET_SESSION', signOut: false }` | the same, without signing out |

Errors: `{ ok: false, error }` with `NOT_LOGGED_IN`, `LOGIN_TIMEOUT`, `LOGIN_CANCELLED` (the login tab was closed), `FORBIDDEN`, `UNKNOWN_TYPE` or `FAILED`. `expiresAt` is the expiry of `refresh_token_1` in milliseconds, or `null`.

## Files

- `manifest.json`: permissions, allowed pages, popup and background worker.
- `src/session.js`: reads the session cookies and signs the browser out.
- `src/background.js`: answers the dashboard.
- `src/login.js`: opens the login tab, waits for your login and reads the access token of that tab.
- `src/popup.html`, `src/popup.js`, `src/popup.css`: the Copy session popup.
- `src/constants.js`: names, patterns, allowed pages and messages.

## Permissions

- `cookies` with host access to `toidispy.com` and its subdomains: to read the session cookies and delete them after handing them over.
- `scripting`: to read the access token from the login tab it opened (only `https://app.toidispy.com`).
