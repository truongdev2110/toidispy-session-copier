import {
  LEADING_DOT_PATTERN,
  PRIMARY_REFRESH_COOKIE,
  REFRESH_COOKIE_PATTERN,
  SIGN_OUT_COOKIE_PATTERN,
  TOIDISPY_DOMAIN,
  USER_ID_COOKIE
} from './constants.js';

const isSessionCookie = (cookie) =>
  cookie.name === USER_ID_COOKIE || REFRESH_COOKIE_PATTERN.test(cookie.name);

const latestByName = (cookies) => {
  const byName = new Map();
  cookies.forEach((cookie) => {
    const current = byName.get(cookie.name);
    if (!current || (cookie.expirationDate ?? 0) > (current.expirationDate ?? 0)) {
      byName.set(cookie.name, cookie);
    }
  });
  return [...byName.values()];
};

const readToidispyCookies = () => chrome.cookies.getAll({ domain: TOIDISPY_DOMAIN });

const cookieUrl = (cookie) =>
  `https://${cookie.domain.replace(LEADING_DOT_PATTERN, '')}${cookie.path}`;

export const readSession = async () => {
  const cookies = latestByName((await readToidispyCookies()).filter(isSessionCookie));
  return {
    cookies,
    refresh: cookies.find((cookie) => cookie.name === PRIMARY_REFRESH_COOKIE),
    userId: cookies.find((cookie) => cookie.name === USER_ID_COOKIE)?.value
  };
};

export const toCookieString = (cookies) =>
  [...cookies]
    .sort((a, b) => (a.name === USER_ID_COOKIE ? -1 : b.name === USER_ID_COOKIE ? 1 : 0))
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join('; ');

export const signOutBrowser = async () => {
  const cookies = (await readToidispyCookies()).filter((cookie) =>
    SIGN_OUT_COOKIE_PATTERN.test(cookie.name)
  );
  await Promise.all(
    cookies.map((cookie) =>
      chrome.cookies.remove({ url: cookieUrl(cookie), name: cookie.name, storeId: cookie.storeId })
    )
  );
};
