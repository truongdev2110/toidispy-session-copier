import { ALLOWED_ORIGINS, ERROR_CODES, MESSAGE_TYPES } from './constants.js';
import { waitForUserLogin } from './login.js';
import { readSession, signOutBrowser, toCookieString } from './session.js';

let pendingLogin = null;

const loginOnce = (returnTab) => {
  pendingLogin ??= waitForUserLogin(returnTab).finally(() => {
    pendingLogin = null;
  });
  return pendingLogin;
};

const getSession = async (message, sender) => {
  let session = await readSession();
  let accessToken = null;
  if (!session.refresh && message.login !== false) {
    const login = await loginOnce(sender.tab);
    if (login.error) return { ok: false, error: login.error };
    accessToken = login.accessToken;
    session = await readSession();
  }
  if (!session.refresh) return { ok: false, error: ERROR_CODES.notLoggedIn };

  const signOut = message.signOut !== false;
  const cookie = toCookieString(session.cookies);
  if (signOut) await signOutBrowser();
  return {
    ok: true,
    session: cookie,
    accessToken,
    userId: session.userId ?? null,
    expiresAt: session.refresh.expirationDate ? session.refresh.expirationDate * 1000 : null,
    signedOut: signOut
  };
};

const handleExternalMessage = async (message, sender) => {
  if (!ALLOWED_ORIGINS.includes(sender.origin)) return { ok: false, error: ERROR_CODES.forbidden };
  if (message?.type === MESSAGE_TYPES.ping) {
    return { ok: true, version: chrome.runtime.getManifest().version };
  }
  if (message?.type === MESSAGE_TYPES.getSession) return getSession(message, sender);
  return { ok: false, error: ERROR_CODES.unknownType };
};

chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  handleExternalMessage(message, sender)
    .then(sendResponse)
    .catch(() => sendResponse({ ok: false, error: ERROR_CODES.failed }));
  return true;
});
