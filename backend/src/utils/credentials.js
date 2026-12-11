/**
 * Shared rules for login identifiers and passwords.
 *
 * Phone numbers are compared on their last 10 digits so that formatting
 * (spaces, dashes, brackets) and an optional country code never matter:
 * "+91 98765 43210" and "9876543210" are the same number.
 */
export function normalizePhone(value = '') {
  return String(value).replace(/\D/g, '').slice(-10);
}

export function phonesMatch(a, b) {
  const na = normalizePhone(a);
  return na.length > 0 && na === normalizePhone(b);
}

/**
 * Login IDs are set per user by an admin: 3–30 small letters, digits, dot,
 * underscore or hyphen, starting with a letter — so one can never look like an
 * email (no '@') or a phone number (always has a letter).
 */
const LOGIN_ID_RE = /^[a-z][a-z0-9._-]{2,29}$/;

export const LOGIN_ID_RULE_MESSAGE =
  'Login ID: 3 to 30 letters, numbers, dots, dashes or underscores, starting with a letter (for example rakesh.k).';
export const LOGIN_ID_TAKEN_MESSAGE = 'That login ID is already taken.';

/** Login IDs are kept trimmed and in small letters, so "Rakesh.K" is "rakesh.k". */
export function normalizeLoginId(value = '') {
  return String(value ?? '').trim().toLowerCase();
}

export function isValidLoginId(value) {
  return typeof value === 'string' && LOGIN_ID_RE.test(value);
}

const PIN_RE = /^\d{6}$/;

export const WEAK_PIN_MESSAGE =
  'That PIN is too easy to guess — avoid the same digit repeated or a run like 123456';

/** A 6-digit PIN that is the same digit repeated (111111) or a straight run (123456, 654321). */
export function isWeakPin(value) {
  return (
    PIN_RE.test(value) &&
    (/^(\d)\1+$/.test(value) || '0123456789'.includes(value) || '9876543210'.includes(value))
  );
}

/**
 * Everyone may use a 6-digit PIN or a password of 8+ chars; admins may also use
 * a 4-digit PIN. A PIN is stored and checked exactly like a password.
 */
export function isValidPasswordForRole(password, role) {
  if (typeof password !== 'string') return false;
  if (password.length >= 8 || PIN_RE.test(password)) return true;
  return role === 'admin' && /^\d{4}$/.test(password);
}

/** Error message for a PIN/password being set, or '' when it is acceptable. */
export function newPasswordError(password, role) {
  if (!isValidPasswordForRole(password, role)) return passwordRuleMessage(role);
  if (isWeakPin(password)) return WEAK_PIN_MESSAGE;
  return '';
}

export function passwordRuleMessage(role) {
  return role === 'admin'
    ? 'Use a 6-digit PIN, or a password of at least 8 characters (admins may also use a 4-digit PIN)'
    : 'Use a 6-digit PIN, or a password of at least 8 characters';
}
