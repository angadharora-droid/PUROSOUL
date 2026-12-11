import type { Role } from '@/types';

/** Mirrors backend/src/utils/credentials.js — keep the two in sync. */

const PIN_RE = /^\d{6}$/;

export const WEAK_PIN_MESSAGE =
  'That PIN is too easy to guess — avoid the same digit repeated or a run like 123456';

/** A 6-digit PIN that is the same digit repeated (111111) or a straight run (123456, 654321). */
export function isWeakPin(value: string) {
  return (
    PIN_RE.test(value) &&
    (/^(\d)\1+$/.test(value) || '0123456789'.includes(value) || '9876543210'.includes(value))
  );
}

/** Everyone may use a 6-digit PIN or 8+ characters; admins may also use a 4-digit PIN. */
export function isValidPasswordForRole(password: string, role: Role) {
  return password.length >= 8 || PIN_RE.test(password) || (role === 'admin' && /^\d{4}$/.test(password));
}

/** react-hook-form validate result for a PIN/password being set. */
export function checkNewPassword(password: string, role: Role): true | string {
  if (!isValidPasswordForRole(password, role)) return passwordRuleMessage(role);
  if (isWeakPin(password)) return WEAK_PIN_MESSAGE;
  return true;
}

export function passwordRuleMessage(role: Role) {
  return role === 'admin'
    ? 'A 6-digit PIN, or a password of at least 8 characters (admins may also use a 4-digit PIN)'
    : 'A 6-digit PIN, or a password of at least 8 characters';
}

/** Loose phone check: 10–15 digits once formatting (spaces, dashes, brackets, +) is removed. */
export function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/** 3–30 small letters, digits, dot, underscore or hyphen, starting with a letter. */
const LOGIN_ID_RE = /^[a-z][a-z0-9._-]{2,29}$/;

export const LOGIN_ID_RULE_MESSAGE =
  'Login ID: 3 to 30 letters, numbers, dots, dashes or underscores, starting with a letter (for example rakesh.k).';

/** Login IDs are kept trimmed and in small letters, so "Rakesh.K" is "rakesh.k". */
export function normalizeLoginId(value: string) {
  return value.trim().toLowerCase();
}

export function isValidLoginId(value: string) {
  return LOGIN_ID_RE.test(normalizeLoginId(value));
}

/** react-hook-form validate result for the optional Login ID field (blank is allowed). */
export function checkLoginId(value: string): true | string {
  return !value.trim() || isValidLoginId(value) || LOGIN_ID_RULE_MESSAGE;
}
