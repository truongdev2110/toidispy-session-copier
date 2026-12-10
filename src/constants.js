export const TOIDISPY_DOMAIN = 'toidispy.com';
export const LOGIN_URL = 'https://app.toidispy.com/';
export const APP_ORIGIN = 'https://app.toidispy.com';
export const ACCESS_TOKEN_STORAGE_KEY = 'accessToken';
export const JWT_PATTERN = /^[\w-]+\.[\w-]+\.[\w-]+$/;

export const USER_ID_COOKIE = 'user_id';
export const PRIMARY_REFRESH_COOKIE = 'refresh_token_1';
export const REFRESH_COOKIE_PATTERN = /^refresh_token_\d{1,3}$/;
export const SIGN_OUT_COOKIE_PATTERN = /^(user_id|token|refresh_token_\d{1,3})$/;
export const LEADING_DOT_PATTERN = /^\./;

export const ALLOWED_ORIGINS = [
  'https://data.welast.vn',
  'https://dash.staging.welast.vn',
  'http://localhost:5001'
];

export const MESSAGE_TYPES = {
  ping: 'PING',
  getSession: 'GET_SESSION'
};

export const ERROR_CODES = {
  forbidden: 'FORBIDDEN',
  unknownType: 'UNKNOWN_TYPE',
  notLoggedIn: 'NOT_LOGGED_IN',
  loginTimeout: 'LOGIN_TIMEOUT',
  loginCancelled: 'LOGIN_CANCELLED',
  failed: 'FAILED'
};

export const LOGIN_TIMEOUT_MS = 3 * 60 * 1000;
export const LOGIN_POLL_MS = 1000;
export const LOGIN_SETTLE_MS = 1500;
export const ACCESS_TOKEN_WAIT_MS = 5000;
export const ACCESS_TOKEN_MIN_LIFETIME_MS = 60 * 1000;

export const COPY_LABEL_RESET_MS = 4000;

export const MESSAGES = {
  loading: 'Reading the toidispy cookies…',
  loggedIn: 'Logged in to toidispy in this browser.',
  loggedOut: 'Not logged in to toidispy in this browser. Log in first, then open this again.',
  copied: 'Copied. Paste it now.',
  copiedSignedOut:
    'Copied, and this browser is signed out of toidispy so it stops renewing the token. Close any toidispy tab and paste the session now.',
  copyFailed: 'Could not copy to the clipboard. Try again.',
  readFailed: 'Could not read the toidispy cookies.',
  noExpiry: 'When the browser closes',
  copyLabel: 'Copy session',
  copiedLabel: 'Copied'
};
