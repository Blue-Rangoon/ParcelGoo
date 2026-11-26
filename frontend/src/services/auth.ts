/**
 * Client-side demonstration authentication for the ParcelGoo university project.
 * Passwords are NEVER stored in plaintext: each password is salted with
 * 16 cryptographically random bytes and hashed using Web Crypto PBKDF2-SHA256
 * (100,000 iterations).
 *
 * Disclaimer: Browser-based authentication is strictly for academic demo use
 * and is not equivalent to server-backed production authentication.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredAccount extends AuthUser {
  saltHex: string;
  hashHex: string;
  iterations: number;
}

const ACCOUNTS_KEY = 'ParcelGoo-demo-accounts-v1';
const SESSION_KEY = 'ParcelGoo-demo-session-v1';
const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const len = hex.length / 2;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  // Copy to an explicit ArrayBuffer to satisfy strict Web Crypto BufferSource typing
  const saltBuf = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuf).set(salt);

  const bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuf,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(bits));
}

function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function setSession(user: AuthUser, remember: boolean): void {
  const serialized = JSON.stringify(user);
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (remember) {
    localStorage.setItem(SESSION_KEY, serialized);
  } else {
    sessionStorage.setItem(SESSION_KEY, serialized);
  }
}

export function getActiveSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.email && parsed.name) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage restriction
  }
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter a full name or username (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const accounts = loadAccounts();
  if (accounts.some((acc) => acc.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Try logging in instead.' };
  }

  const salt = new Uint8Array(16);
  window.crypto.getRandomValues(salt);
  const hashHex = await hashPassword(password, salt);

  const account: StoredAccount = {
    id: `usr_${bytesToHex(salt.slice(0, 6))}`,
    name: cleanName,
    email: cleanEmail,
    createdAt: new Date().toISOString(),
    saltHex: bytesToHex(salt),
    hashHex,
    iterations: PBKDF2_ITERATIONS,
  };

  accounts.push(account);
  saveAccounts(accounts);

  const user: AuthUser = {
    id: account.id,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
  };
  setSession(user, true);
  return { ok: true, user };
}

export async function loginUser(
  email: string,
  password: string,
  remember: boolean
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const accounts = loadAccounts();
  const match = accounts.find((acc) => acc.email === cleanEmail);

  if (!match) {
    return { ok: false, error: 'Invalid email or password. No matching demo account found.' };
  }

  const salt = hexToBytes(match.saltHex);
  const derivedHex = await hashPassword(password, salt);

  if (!constantTimeEqual(derivedHex, match.hashHex)) {
    return { ok: false, error: 'Invalid email or password. Please verify your credentials.' };
  }

  const user: AuthUser = {
    id: match.id,
    name: match.name,
    email: match.email,
    createdAt: match.createdAt,
  };
  setSession(user, remember);
  return { ok: true, user };
}

/**
 * Allows visitors evaluating the interface to enter the demo dashboard using
 * a standard salted demo account created dynamically via Web Crypto.
 */
export const DEMO_EMAIL = 'seller@ParcelGoo.edu';
export const DEMO_NAME = 'Demo Seller (Course Review)';

export async function ensureDemoUserLogin(): Promise<AuthUser> {
  const accounts = loadAccounts();
  let existing = accounts.find((a) => a.email === DEMO_EMAIL);
  if (!existing) {
    const salt = new Uint8Array(16);
    window.crypto.getRandomValues(salt);
    const hashHex = await hashPassword('ParcelGooDemo!2026', salt);
    existing = {
      id: 'usr_demo_edu',
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      createdAt: new Date().toISOString(),
      saltHex: bytesToHex(salt),
      hashHex,
      iterations: PBKDF2_ITERATIONS,
    };
    accounts.push(existing);
    saveAccounts(accounts);
  }
  const user: AuthUser = {
    id: existing.id,
    name: existing.name,
    email: existing.email,
    createdAt: existing.createdAt,
  };
  setSession(user, true);
  return user;
}
