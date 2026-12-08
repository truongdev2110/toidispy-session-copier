import {
  ERROR_CODES,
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
  try {
    return await waitForSettledSession(() => closed, Date.now() + LOGIN_TIMEOUT_MS);
  } finally {
    chrome.tabs.onRemoved.removeListener(onRemoved);
    if (!closed) await chrome.tabs.remove(loginTab.id).catch(() => undefined);
    await returnTo(returnTab);
  }
};
