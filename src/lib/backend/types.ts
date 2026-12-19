import type { Deck } from "../types";
import type { ThemeId } from "../themes";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  phone: string;
}

export interface Profile {
  name: string;
  phone: string;
}

export interface SavedDeck {
  id: string;
  name: string;
  repoKey: string;
  repoUrl: string;
  themeId: ThemeId;
  description: string;
  deck: Deck;
  syncedAt: string;
  updatedAt: string;
}

export interface SaveInput {
  repoUrl: string;
  themeId: ThemeId;
  description: string;
  deck: Deck;
  /** Only set when the deck content was just regenerated. */
  syncedAt?: string;
}

export interface SignUpResult {
  user: AppUser | null;
  /** True when the provider emails a confirmation link before sign-in. */
  needsConfirmation: boolean;
}

export interface Backend {
  /** "supabase" when its env vars are set; otherwise a browser-only local store. */
  kind: "supabase" | "local";
  getUser(): Promise<AppUser | null>;
  onAuthChange(cb: (user: AppUser | null) => void): () => void;
  signUp(email: string, password: string, profile: Profile): Promise<SignUpResult>;
  /** `identifier` is an email (or a phone number in local mode). */
  signIn(identifier: string, password: string): Promise<AppUser>;
  signOut(): Promise<void>;
  /** Emails a reset link (Supabase) or, in local mode, resets directly. */
  requestPasswordReset(email: string): Promise<{ emailed: boolean }>;
  updatePassword(password: string, email?: string): Promise<void>;
  resendVerification(email: string): Promise<void>;
  /** Removes the signed-in user's profile and decks. */
  deleteAccount(): Promise<void>;
  listDecks(): Promise<SavedDeck[]>;
  upsertDeck(input: SaveInput): Promise<SavedDeck>;
  renameDeck(id: string, name: string): Promise<void>;
  deleteDeck(id: string): Promise<void>;
  /** Returns a share id, or null when the backend cannot host shared decks. */
  createShare(deck: Deck, themeId: ThemeId): Promise<string | null>;
  getShare(id: string): Promise<{ deck: Deck; themeId: ThemeId } | null>;
  logNote(note: {
    repoUrl: string;
    slideNumber: number;
    note: string;
    outcome: string;
  }): Promise<void>;
}

/** An error whose message is safe and friendly to show as-is. */
export class FriendlyError extends Error {}
