/**
 * Tracky, TrackFlow's customer support chat on the public website.
 *
 * The protocol lives in `lib/agent-chat.ts` (shared with the backoffice); this file
 * holds what only the website's Tracky needs, as plain TypeScript so Jest can run it:
 * the words Tracky opens with, where its bubble shows, and the widget's remembered state.
 */

export const TRACKY_NAME = "Tracky";
export const TRACKY_PATH = "/tracky";

/** Drawn by the page as the first bubble of every conversation: it is not stored on the server. */
import { chatCopy } from "@/lib/i18n/chat-copy";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";

export const TRACKY_GREETING = chatCopy.en.greeting;

/** Matches `MAX_QUESTION_LENGTH` in `services/knowledge/models.py`, which the chat enforces too. */
export const MAX_MESSAGE_LENGTH = 1000;

/** What customers ask most, offered while a conversation is still empty. */
export const STARTER_QUESTIONS: readonly string[] = [
  "Where is my order?",
  "How do I return an item?",
  "How long does delivery take?",
  "My parcel is lost, what can I do?",
];

const SPANISH_QUESTIONS = [
  "¿Dónde está mi pedido?",
  "¿Cómo devuelvo un artículo?",
  "¿Cuánto tarda la entrega?",
  "Perdí mi paquete, ¿qué puedo hacer?",
];

export function starterQuestions(locale: Locale = "en"): readonly string[] {
  return locale === "es" ? SPANISH_QUESTIONS : STARTER_QUESTIONS;
}

/** The text to send, or null when it is empty or too long. */
export function normaliseMessage(text: string): string | null {
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_MESSAGE_LENGTH ? trimmed : null;
}

/** Why `text` cannot be sent, in words for the person typing it. */
export function messageProblem(text: string, locale: Locale = "en"): string {
  if (locale === "es") {
    return text.trim().length === 0
      ? "Escribe un mensaje primero."
      : `El mensaje debe tener como máximo ${formatNumber(locale, MAX_MESSAGE_LENGTH)} caracteres.`;
  }
  return text.trim().length === 0
    ? "Type a message first."
    : `Keep the message under ${formatNumber(locale, MAX_MESSAGE_LENGTH)} characters.`;
}

/**
 * Pages where the bubble stays out of the way: the Tracky page already shows the same
 * conversation, and the sign-in pages are where a visitor goes to be able to chat.
 */
const PAGES_WITHOUT_BUBBLE: readonly string[] = [
  TRACKY_PATH,
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

export function showsTrackyBubble(pathname: string | null): boolean {
  if (!pathname) return true;
  return !PAGES_WITHOUT_BUBBLE.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * The widget, as the person left it:
 * - `closed`: only the bubble, and no conversation going on;
 * - `open`: the chat panel;
 * - `minimized`: only the bubble, with the conversation kept for when it opens again.
 */
export type WidgetState = "closed" | "open" | "minimized";

export const WIDGET_STORAGE_KEY = "trackflow.tracky.widget";

/** Per tab (`sessionStorage`): survives a reload and the round trip through sign-in. */
export function readWidgetState(): WidgetState {
  if (typeof window === "undefined") return "closed";
  try {
    const value = window.sessionStorage.getItem(WIDGET_STORAGE_KEY);
    return value === "open" || value === "minimized" ? value : "closed";
  } catch {
    return "closed";
  }
}

export function storeWidgetState(state: WidgetState): void {
  try {
    if (state === "closed") window.sessionStorage.removeItem(WIDGET_STORAGE_KEY);
    else window.sessionStorage.setItem(WIDGET_STORAGE_KEY, state);
  } catch {
    // Storage is blocked: the widget still works, it just forgets on reload.
  }
}

// The widget's state as a tiny store, read through `useSyncExternalStore`: the server
// renders `closed` (it cannot see `sessionStorage`), and the browser takes over after
// hydration without a mismatch.
let widgetState: WidgetState | null = null;
const widgetListeners = new Set<() => void>();

export function getWidgetState(): WidgetState {
  if (widgetState === null) widgetState = readWidgetState();
  return widgetState;
}

export function getServerWidgetState(): WidgetState {
  return "closed";
}

export function setWidgetState(next: WidgetState): void {
  if (next === getWidgetState()) return;
  widgetState = next;
  storeWidgetState(next);
  widgetListeners.forEach((listener) => listener());
}

export function subscribeWidgetState(listener: () => void): () => void {
  widgetListeners.add(listener);
  return () => {
    widgetListeners.delete(listener);
  };
}

/** Test helper: forget the state read from storage, as a fresh page load would. */
export function resetWidgetState(): void {
  widgetState = null;
}
