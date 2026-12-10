import {
  ACCESS_TOKEN_MIN_LIFETIME_MS,
  ACCESS_TOKEN_STORAGE_KEY,
  ACCESS_TOKEN_WAIT_MS,
  APP_ORIGIN,
  ERROR_CODES,
  JWT_PATTERN,
  LOGIN_POLL_MS,
  LOGIN_SETTLE_MS,
  LOGIN_TIMEOUT_MS,
  LOGIN_URL
} from './constants.js';
import { readSession } from './session.js';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForSettledSession = async (isClosed, deadline) => {
  let lastValue = null;
  let unchangedSince = 0;
  while (Date.now() < deadline) {
    if (isClosed()) return { error: ERROR_CODES.loginCancelled };
    const value = (await readSession()).refresh?.value ?? null;
    if (!value || value !== lastValue) {
      lastValue = value;
      unchangedSince = Date.now();
    } else if (Date.now() - unchangedSince >= LOGIN_SETTLE_MS) {
      return { ok: true };
    }
    await delay(LOGIN_POLL_MS);
  }
  return { error: ERROR_CODES.loginTimeout };
};

const readJwtExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload?.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

const isFreshToken = (token) => {
  if (typeof token !== 'string' || !JWT_PATTERN.test(token)) return false;
  const expiresAt = readJwtExpiry(token);
  return expiresAt !== null && expiresAt - ACCESS_TOKEN_MIN_LIFETIME_MS > Date.now();
};

const readAccessToken = async (tabId) => {
  const [injection] = await chrome.scripting
    .executeScript({
      target: { tabId },
      func: (origin, key) => (location.origin === origin ? localStorage.getItem(key) : null),
      args: [APP_ORIGIN, ACCESS_TOKEN_STORAGE_KEY]
    })
    .catch(() => []);
  const token = injection?.result;
  return isFreshToken(token) ? token : null;
};

const waitForAccessToken = async (tabId, isClosed, deadline) => {
  while (Date.now() < deadline && !isClosed()) {
    const token = await readAccessToken(tabId);
    if (token) return token;
    await delay(LOGIN_POLL_MS);
  }
  return null;
};

const returnTo = async (tab) => {
  if (tab?.id === undefined) return;
  await chrome.tabs.update(tab.id, { active: true }).catch(() => undefined);
  await chrome.windows.update(tab.windowId, { focused: true }).catch(() => undefined);
};

export const waitForUserLogin = async (returnTab) => {
  const loginTab = await chrome.tabs.create({ url: LOGIN_URL, active: true });
  let closed = false;
  const onRemoved = (tabId) => {
    if (tabId === loginTab.id) closed = true;
  };
  chrome.tabs.onRemoved.addListener(onRemoved);
  const isClosed = () => closed;
  try {
    const login = await waitForSettledSession(isClosed, Date.now() + LOGIN_TIMEOUT_MS);
    if (login.error) return login;
    const deadline = Date.now() + ACCESS_TOKEN_WAIT_MS;
    return { ok: true, accessToken: await waitForAccessToken(loginTab.id, isClosed, deadline) };
  } finally {
    chrome.tabs.onRemoved.removeListener(onRemoved);
    if (!closed) await chrome.tabs.remove(loginTab.id).catch(() => undefined);
    await returnTo(returnTab);
  }
};
