import type { Locale } from "./config";

export const chatCopy = {
  en: {
    greeting: "Hi, I'm Tracky! How can I help you today?",
    online: "Online",
    live: "Live",
    connecting: "Connecting…",
    offline: "Offline",
    reconnecting: (seconds: number) => `Reconnecting in ${seconds} s…`,
    disconnected: "Not connected right now. Your message is kept; send it once Tracky is back online.",
    answerStopped: "Answer stopped.",
    noAnswer: (failure?: string) => `No answer: ${failure ?? "Tracky could not answer."}`,
  },
  es: {
    greeting: "¡Hola, soy Tracky! ¿En qué puedo ayudarte hoy?",
    online: "En línea",
    live: "En directo",
    connecting: "Conectando…",
    offline: "Sin conexión",
    reconnecting: (seconds: number) => `Reconectando en ${seconds} s…`,
    disconnected: "No hay conexión. Tu mensaje se conserva; envíalo cuando Tracky vuelva a estar en línea.",
    answerStopped: "Respuesta detenida.",
    noAnswer: (failure?: string) => `Sin respuesta: ${failure ?? "Tracky no pudo responder."}`,
  },
};

const spanishErrors: ReadonlyMap<string, string> = new Map([
  ["frame_too_large", "El mensaje es demasiado largo."],
  ["invalid_event", "No se pudo procesar el mensaje. Inténtalo de nuevo."],
  ["wrong_session", "Esta conexión pertenece a otra conversación."],
  ["observer_read_only", "Solo puedes ver esta conversación; no puedes escribir en ella."],
  ["rate_limited", "Has enviado muchos mensajes en poco tiempo. Espera un minuto e inténtalo de nuevo."],
  ["ai_paused", "Tracky está en pausa. Inténtalo de nuevo más tarde."],
  ["session_closed", "Esta conversación está cerrada. Inicia una nueva."],
]);

export function localizeChatNotice(notice: string, code: string | null | undefined, locale: Locale): string {
  return locale === "es" && code ? (spanishErrors.get(code) ?? notice) : notice;
}
