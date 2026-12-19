import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { repoKey } from "../cache";
import { isThemeId } from "../themes";
import { passwordError } from "../password";
import type { Deck } from "../types";
import {
  FriendlyError,
  type AppUser,
  type Backend,
  type SavedDeck,
  type SaveInput,
} from "./types";

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string,
  );
  return client;
}

const toUser = (u: User | null | undefined): AppUser | null =>
  u
    ? {
        id: u.id,
        email: u.email ?? "",
        name: String(u.user_metadata?.full_name ?? ""),
        phone: String(u.user_metadata?.phone ?? ""),
      }
    : null;

function friendly(err: { message?: string } | null): FriendlyError {
  const m = err?.message ?? "";
  if (/invalid login credentials/i.test(m))
    return new FriendlyError("That email and password don't match yet. Double-check and try again. ℹ️");
  if (/already registered|already been registered/i.test(m))
    return new FriendlyError("An account with this email already exists. Try signing in instead. ℹ️");
  if (/password/i.test(m) && /(least|short|weak|characters)/i.test(m))
    return new FriendlyError("Use at least 8 characters for your password. ℹ️");
  if (/rate limit|too many/i.test(m))
    return new FriendlyError("That's a lot of attempts at once. Please try again in a little while. ⏳");
  if (/not confirmed/i.test(m))
    return new FriendlyError("Please confirm your email first. Check your inbox for the link. ℹ️");
  if (/valid email|invalid.*email/i.test(m))
    return new FriendlyError("That email doesn't look right yet. Please check it. ℹ️");
  return new FriendlyError("Something took a little longer than expected. Please try again. 🔄");
}

interface DeckRow {
  id: string;
  repo_key: string;
  repo_url: string;
  name: string;
  theme_id: string;
  description: string;
  deck: Deck;
  synced_at: string;
  updated_at: string;
}

const toSaved = (r: DeckRow): SavedDeck => ({
  id: r.id,
  name: r.name,
  repoKey: r.repo_key,
  repoUrl: r.repo_url,
  themeId: isThemeId(r.theme_id) ? r.theme_id : "minimal-light",
  description: r.description,
  deck: r.deck,
  syncedAt: r.synced_at,
  updatedAt: r.updated_at,
});

async function requireUser(): Promise<AppUser> {
  const { data } = await sb().auth.getSession();
  const user = toUser(data.session?.user);
  if (!user) throw new FriendlyError("Please sign in to save decks. ℹ️");
  return user;
}

export const supabaseBackend: Backend = {
  kind: "supabase",

  async getUser() {
    const { data } = await sb().auth.getSession();
    return toUser(data.session?.user);
  },

  onAuthChange(cb) {
    const { data } = sb().auth.onAuthStateChange((_event, session) =>
      cb(toUser(session?.user)),
    );
    return () => data.subscription.unsubscribe();
  },

  async signUp(email, password, profile) {
    const bad = passwordError(password);
    if (bad) throw new FriendlyError(bad);
    const { data, error } = await sb().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/verified`, data: { full_name: profile.name, phone: profile.phone } },
    });
    if (error) throw friendly(error);
    return { user: toUser(data.session?.user), needsConfirmation: !data.session };
  },

  async signIn(identifier, password) {
    if (!identifier.includes("@"))
      throw new FriendlyError("Please sign in with the email you registered with. Phone sign-in needs an SMS provider. ℹ️");
    const { data, error } = await sb().auth.signInWithPassword({ email: identifier.trim(), password });
    if (error || !data.user) throw friendly(error);
    return toUser(data.user)!;
  },

  async signOut() {
    await sb().auth.signOut();
  },

  async requestPasswordReset(email) {
    const { error } = await sb().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw friendly(error);
    return { emailed: true };
  },

  async updatePassword(password) {
    const bad = passwordError(password);
    if (bad) throw new FriendlyError(bad);
    const { error } = await sb().auth.updateUser({ password });
    if (error) throw friendly(error);
  },

  async resendVerification(email) {
    const { error } = await sb().auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/verified` },
    });
    if (error) throw friendly(error);
  },

  async deleteAccount() {
    const { error } = await sb().rpc("delete_my_account");
    if (error) throw friendly(error);
    await sb().auth.signOut();
  },

  async listDecks() {
    const { data, error } = await sb()
      .from("decks")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) throw friendly(error);
    return (data as DeckRow[]).map(toSaved);
  },

  async upsertDeck(input: SaveInput) {
    const user = await requireUser();
    const key = repoKey(input.repoUrl) ?? input.repoUrl.toLowerCase();
    const now = new Date().toISOString();
    const { data: existing } = await sb()
      .from("decks")
      .select("name")
      .eq("repo_key", key)
      .maybeSingle();
    const { data, error } = await sb()
      .from("decks")
      .upsert(
        {
          user_id: user.id,
          repo_key: key,
          repo_url: input.deck.repoUrl,
          name: existing?.name ?? input.deck.title,
          theme_id: input.themeId,
          description: input.description,
          deck: input.deck,
          synced_at: input.syncedAt ?? now,
          updated_at: now,
        },
        { onConflict: "user_id,repo_key" },
      )
      .select()
      .single();
    if (error) throw friendly(error);
    return toSaved(data as DeckRow);
  },

  async renameDeck(id, name) {
    const { error } = await sb()
      .from("decks")
      .update({ name: name.trim().slice(0, 120), updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw friendly(error);
  },

  async deleteDeck(id) {
    const { error } = await sb().from("decks").delete().eq("id", id);
    if (error) throw friendly(error);
  },

  async createShare(deck, themeId) {
    const { data, error } = await sb().rpc("create_share", {
      p_deck: deck,
      p_theme: themeId,
    });
    if (error) throw friendly(error);
    return data as string;
  },

  async getShare(id) {
    const { data, error } = await sb().rpc("get_share", { p_id: id });
    if (error || !Array.isArray(data) || !data[0]) return null;
    const row = data[0] as { deck: Deck; theme_id: string };
    return {
      deck: row.deck,
      themeId: isThemeId(row.theme_id) ? row.theme_id : "minimal-light",
    };
  },

  async logNote(n) {
    await sb().from("revision_notes").insert({
      repo_url: n.repoUrl,
      slide_number: n.slideNumber,
      note: n.note.slice(0, 500),
      outcome: n.outcome,
    });
  },
};
