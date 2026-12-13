import { Chat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { finishRoseRequest } from "./roseMeasurement";

/**
 * One Rose conversation per browser tab, owned at module level so it survives
 * route changes (each page remounts SiteLayout and the dock). Persisted in
 * sessionStorage only: no cookies, no localStorage, no server transcript.
 * It ends after 60 minutes of inactivity, on Clear, and when the page is reloaded.
 */
export const STORAGE_KEY = "rose_conversation_v1";
export const SCHEMA_VERSION = 1;
export const INACTIVITY_MS = 60 * 60 * 1000;
export const MAX_STORED_MESSAGES = 60;
export const MAX_STORED_BYTES = 150_000;
/** Messages sent to the model per request; the server rejects more than 40. */
export const MAX_SENT_MESSAGES = 20;

type Stored = { v: number; updatedAt: number; messages: UIMessage[] };

const storage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
};

const isMessage = (m: unknown): m is UIMessage =>
  !!m &&
  typeof m === "object" &&
  typeof (m as UIMessage).id === "string" &&
  ((m as UIMessage).role === "user" || (m as UIMessage).role === "assistant") &&
  Array.isArray((m as UIMessage).parts);

export const loadMessages = (now = Date.now()): UIMessage[] => {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw) as Partial<Stored>;
    if (
      data?.v !== SCHEMA_VERSION ||
      typeof data.updatedAt !== "number" ||
      now - data.updatedAt > INACTIVITY_MS ||
      !Array.isArray(data.messages)
    ) {
      s.removeItem(STORAGE_KEY);
      return [];
    }
    return data.messages.filter(isMessage).slice(-MAX_STORED_MESSAGES);
  } catch {
    try { s.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    return [];
  }
};

export const saveMessages = (messages: UIMessage[], now = Date.now()) => {
  const s = storage();
  if (!s) return;
  try {
    if (!messages.length) return s.removeItem(STORAGE_KEY);
    let kept = messages.slice(-MAX_STORED_MESSAGES);
    let json = JSON.stringify({ v: SCHEMA_VERSION, updatedAt: now, messages: kept });
    while (json.length > MAX_STORED_BYTES && kept.length > 1) {
      kept = kept.slice(Math.ceil(kept.length / 4));
      json = JSON.stringify({ v: SCHEMA_VERSION, updatedAt: now, messages: kept });
    }
    s.setItem(STORAGE_KEY, json);
  } catch {
    /* quota or disabled storage: the conversation simply stays in memory */
  }
};

export const clearStoredMessages = () => {
  try { storage()?.removeItem(STORAGE_KEY); } catch { /* ignore */ }
};

/**
 * A reload erases the conversation; in-app navigation, back/forward and new
 * navigations keep it. Runs once per page load, when this module is first evaluated.
 */
export const clearOnReload = (
  entries: ReadonlyArray<{ type?: string }> = typeof performance !== "undefined" && performance.getEntriesByType
    ? (performance.getEntriesByType("navigation") as PerformanceNavigationTiming[])
    : [],
): boolean => {
  if (entries[0]?.type !== "reload") return false;
  clearStoredMessages();
  return true;
};
clearOnReload();

/** Most recent messages, starting on a user turn, capped for the model. */
export const selectRecent = (messages: UIMessage[], max = MAX_SENT_MESSAGES): UIMessage[] => {
  // Local light acknowledgements are not model answers and must not enter signed model history.
  const recent = messages.filter(m => !(m.metadata as { rose_local_control?: boolean } | undefined)?.rose_local_control).slice(-max);
  const firstUser = recent.findIndex((m) => m.role === "user");
  return firstUser > 0 ? recent.slice(firstUser) : recent;
};

const makeChat = (id: string, messages: UIMessage[]) => {
  const owner = `${id}:${crypto.randomUUID()}`;
  return new Chat<UIMessage>({
    id: owner,
    messages,
    onError: () => finishRoseRequest(true, owner),
    onFinish: ({ isAbort, isDisconnect, isError, message }) => {
      const hasAnswer = message.parts.some((p) =>
        (p.type === "text" && p.text.trim().length > 0) || p.type === "tool-propose_booking");
      const booking = message.parts.some((p) => p.type === "tool-propose_booking");
      finishRoseRequest(isAbort || isDisconnect || isError || !hasAnswer, owner, booking ? message.id : undefined);
    },
    transport: new DefaultChatTransport({
      api: `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rose-chat`,
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      prepareSendMessagesRequest: ({ messages: all, body }) => ({
        // The session id lets rose-chat record an empty-answer retry (kind, outcome, path); it carries no text.
        body: { ...(body ?? {}), session_id: id, messages: selectRecent(all) },
      }),
    }),
  });
};

let current: Chat<UIMessage> | null = null;
let openState = false;

export const getRoseChat = (id: string): Chat<UIMessage> => {
  if (!current) current = makeChat(id, loadMessages());
  return current;
};

/** Drops an expired conversation before reuse (e.g. tab left idle for an hour). */
export const expireIfIdle = (id: string): Chat<UIMessage> | null => {
  if (storage() && current && current.messages.length && loadMessages().length === 0) {
    return resetRoseChat(id);
  }
  return null;
};

export const resetRoseChat = (id: string): Chat<UIMessage> => {
  if (current) finishRoseRequest(true, current.id);
  void current?.stop();
  clearStoredMessages();
  current = makeChat(id, []);
  return current;
};

export const getRoseOpen = () => openState;
export const setRoseOpen = (v: boolean) => { openState = v; };

/** On a computer, the visitor minimised the resting composer to the bar: kept for this tab (sessionStorage). */
export const MINIMISED_KEY = "rose_minimised";
export const getRoseMinimised = (): boolean => {
  try { return storage()?.getItem(MINIMISED_KEY) === "1"; } catch { return false; }
};
export const setRoseMinimised = (v: boolean) => {
  try { if (v) storage()?.setItem(MINIMISED_KEY, "1"); else storage()?.removeItem(MINIMISED_KEY); } catch { /* ignore */ }
};


export const SESSION_KEY = "rose_session";

/** The anonymous id of this tab, shared by the dock and the Listen provider. */
export const getSessionId = (): string => {
  if (typeof window === "undefined") return "";
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ??
        `s_${Date.now()}_${Math.random().toString(36).slice(2)}`).slice(0, 64);
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
};
