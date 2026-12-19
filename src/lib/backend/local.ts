import { passwordError } from "../password";
import { repoKey } from "../cache";
import { isThemeId } from "../themes";
import {
  FriendlyError,
  type AppUser,
  type Backend,
  type SavedDeck,
  type SaveInput,
} from "./types";

/**
 * Dev-safe fallback used when Supabase env vars are not set. Accounts and decks
 * live in this browser only (localStorage), so they do not sync across devices.
 */
const USERS = "rp.local.users";
const SESSION = "rp.local.session";
const NOTES = "rp.local.notes";
const decksKey = (uid: string) => `rp.local.decks.${uid}`;

interface LocalUser {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  salt: string;
  hash: string;
}

const listeners = new Set<(u: AppUser | null) => void>();
const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new FriendlyError("Your browser couldn't save that right now. Please free some space and retry. 🛠️");
  }
};
const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
      key,
      256,
    ),
  );
}

const publicUser = (u: LocalUser): AppUser => ({ id: u.id, email: u.email, name: u.name ?? "", phone: u.phone ?? "" });
const emit = (u: AppUser | null) => listeners.forEach((cb) => cb(u));

function currentUser(): AppUser | null {
  const id = read<string | null>(SESSION, null);
  const user = read<LocalUser[]>(USERS, []).find((u) => u.id === id);
  return user ? publicUser(user) : null;
}

function requireUser(): AppUser {
  const u = currentUser();
  if (!u) throw new FriendlyError("Please sign in to save decks. ℹ️");
  return u;
}

export const localBackend: Backend = {
  kind: "local",

  async getUser() {
    return currentUser();
  },

  onAuthChange(cb) {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },

  async signUp(email, password, profile) {
    const bad = passwordError(password);
    if (bad) throw new FriendlyError(bad);
    const clean = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean))
      throw new FriendlyError("That email doesn't look right yet. Please check it. ℹ️");
    if (password.length < 8)
      throw new FriendlyError("Use at least 8 characters for your password. ℹ️");
    const users = read<LocalUser[]>(USERS, []);
    if (users.some((u) => u.email === clean))
      throw new FriendlyError("An account with this email already exists. Try signing in instead. ℹ️");
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
    const user: LocalUser = {
      id: crypto.randomUUID(),
      email: clean,
      name: profile.name,
      phone: profile.phone,
      salt,
      hash: await hashPassword(password, salt),
    };
    write(USERS, [...users, user]);
    write(SESSION, user.id);
    emit(publicUser(user));
    return { user: publicUser(user), needsConfirmation: false };
  },

  async signIn(identifier, password) {
    const clean = identifier.trim().toLowerCase();
    const digits = clean.replace(/\D/g, "");
    const user = read<LocalUser[]>(USERS, []).find(
      (u) => u.email === clean || (!clean.includes("@") && digits.length > 6 && (u.phone ?? "").replace(/\D/g, "") === digits),
    );
    if (!user || (await hashPassword(password, user.salt)) !== user.hash)
      throw new FriendlyError("That email and password don't match yet. Double-check and try again. ℹ️");
    write(SESSION, user.id);
    emit(publicUser(user));
    return publicUser(user);
  },

  async signOut() {
    localStorage.removeItem(SESSION);
    emit(null);
  },

  async requestPasswordReset(email) {
    const clean = email.trim().toLowerCase();
    if (!read<LocalUser[]>(USERS, []).some((u) => u.email === clean))
      throw new FriendlyError("We couldn't find an account with that email. Please check it. ℹ️");
    return { emailed: false };
  },

  async updatePassword(password, email) {
    const bad = passwordError(password);
    if (bad) throw new FriendlyError(bad);
    const users = read<LocalUser[]>(USERS, []);
    const id = read<string | null>(SESSION, null);
    const target = users.find((u) => (email ? u.email === email.trim().toLowerCase() : u.id === id));
    if (!target) throw new FriendlyError("We couldn't find that account. Please check the email. ℹ️");
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
    target.salt = salt;
    target.hash = await hashPassword(password, salt);
    write(USERS, users);
  },

  async resendVerification() {
    /* local accounts need no verification */
  },

  async deleteAccount() {
    const user = requireUser();
    write(USERS, read<LocalUser[]>(USERS, []).filter((u) => u.id !== user.id));
    localStorage.removeItem(decksKey(user.id));
    localStorage.removeItem(SESSION);
    emit(null);
  },

  async listDecks() {
    const user = requireUser();
    return read<SavedDeck[]>(decksKey(user.id), []).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  },

  async upsertDeck(input: SaveInput) {
    const user = requireUser();
    const key = repoKey(input.repoUrl) ?? input.repoUrl.toLowerCase();
    const all = read<SavedDeck[]>(decksKey(user.id), []);
    const now = new Date().toISOString();
    const existing = all.find((d) => d.repoKey === key);
    const saved: SavedDeck = {
      id: existing?.id ?? crypto.randomUUID(),
      name: existing?.name ?? input.deck.title,
      repoKey: key,
      repoUrl: input.deck.repoUrl,
      themeId: isThemeId(input.themeId) ? input.themeId : "minimal-light",
      description: input.description,
      deck: input.deck,
      syncedAt: input.syncedAt ?? now,
      updatedAt: now,
    };
    write(decksKey(user.id), [...all.filter((d) => d.repoKey !== key), saved]);
    return saved;
  },

  async renameDeck(id, name) {
    const user = requireUser();
    const all = read<SavedDeck[]>(decksKey(user.id), []);
    write(
      decksKey(user.id),
      all.map((d) =>
        d.id === id
          ? { ...d, name: name.trim().slice(0, 120), updatedAt: new Date().toISOString() }
          : d,
      ),
    );
  },

  async deleteDeck(id) {
    const user = requireUser();
    write(
      decksKey(user.id),
      read<SavedDeck[]>(decksKey(user.id), []).filter((d) => d.id !== id),
    );
  },

  async createShare() {
    return null;
  },

  async getShare() {
    return null;
  },

  async logNote(n) {
    const all = read<unknown[]>(NOTES, []);
    write(NOTES, [...all.slice(-49), { ...n, at: new Date().toISOString() }]);
  },
};
