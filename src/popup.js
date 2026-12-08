import { COPY_LABEL_RESET_MS, LOGIN_URL, MESSAGES } from './constants.js';
import { readSession, signOutBrowser, toCookieString } from './session.js';

const elements = {
  status: document.getElementById('status'),
  details: document.getElementById('details'),
  userId: document.getElementById('user-id'),
  expires: document.getElementById('expires'),
  signOut: document.getElementById('sign-out'),
  copy: document.getElementById('copy'),
  login: document.getElementById('login')
};

const formatExpiry = (cookie) =>
  cookie.expirationDate
    ? new Date(cookie.expirationDate * 1000).toLocaleString()
    : MESSAGES.noExpiry;

const showStatus = (text, tone) => {
  elements.status.textContent = text;
  elements.status.className = tone ? `status ${tone}` : 'status';
};

const render = (session) => {
  const loggedIn = Boolean(session.refresh);
  showStatus(loggedIn ? MESSAGES.loggedIn : MESSAGES.loggedOut, loggedIn ? 'ok' : 'error');
  elements.details.hidden = !loggedIn;
  elements.copy.disabled = !loggedIn;
  elements.login.hidden = loggedIn;
  if (!loggedIn) return;
  elements.userId.textContent = session.userId ?? '-';
  elements.expires.textContent = formatExpiry(session.refresh);
};

const handleCopy = async () => {
  elements.copy.disabled = true;
  try {
    const session = await readSession();
    if (!session.refresh) {
      render(session);
      return;
    }
    await navigator.clipboard.writeText(toCookieString(session.cookies));
    if (elements.signOut.checked) await signOutBrowser();
    showStatus(elements.signOut.checked ? MESSAGES.copiedSignedOut : MESSAGES.copied, 'ok');
    elements.copy.textContent = MESSAGES.copiedLabel;
    setTimeout(() => {
      elements.copy.textContent = MESSAGES.copyLabel;
    }, COPY_LABEL_RESET_MS);
  } catch {
    showStatus(MESSAGES.copyFailed, 'error');
  } finally {
    elements.copy.disabled = !(await readSession().catch(() => ({}))).refresh;
  }
};

const init = async () => {
  elements.login.href = LOGIN_URL;
  elements.copy.textContent = MESSAGES.copyLabel;
  elements.copy.addEventListener('click', handleCopy);
  showStatus(MESSAGES.loading);
  try {
    render(await readSession());
  } catch {
    showStatus(MESSAGES.readFailed, 'error');
  }
};

init();
