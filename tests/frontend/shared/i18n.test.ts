import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { ApiError } from "@identity-api-client";
import { chatReducer, frameForInput, initialChatState, interruptFrame } from "@/lib/agent-chat";
import { describeError, GENERAL_ERROR_COPY } from "@/lib/friendly-error";
import { localizeApiMessage } from "@/lib/i18n/api-messages";
import { localizeChatNotice } from "@/lib/i18n/chat-copy";
import { localeFromCookie } from "@/lib/i18n/config";
import { formatCurrency, formatDate, formatNumber } from "@/lib/i18n/format";
import { en, es } from "@/lib/i18n/messages";
import { localizeApiMessage as websiteApiMessage } from "../../../uis/website/lib/i18n/api-messages";
import { localizeApiMessage as backofficeApiMessage } from "../../../uis/backoffice/lib/i18n/api-messages";
import { chatCopy as websiteChatCopy } from "../../../uis/website/lib/i18n/chat-copy";
import { chatCopy as backofficeChatCopy } from "../../../uis/backoffice/lib/i18n/chat-copy";

function checkDictionary(english: unknown, spanish: unknown) {
  expect(typeof spanish).toBe(typeof english);
  if (typeof english === "string") {
    expect(spanish).toEqual(expect.stringMatching(/\S/));
  } else if (english && spanish && typeof english === "object" && typeof spanish === "object") {
    const keys = Object.keys(english);
    expect(Object.keys(spanish).sort()).toEqual(keys.sort());
    for (const key of keys) {
      checkDictionary(Reflect.get(english, key), Reflect.get(spanish, key));
    }
  }
}

test("both dictionaries have the same shape and no blank Spanish strings", () => {
  checkDictionary(en, es);
});

test("the locale cookie is exact and English is the fallback", () => {
  expect(localeFromCookie("other=1; trackflow.locale=es")).toBe("es");
  expect(localeFromCookie("trackflow.locale=fr")).toBe("en");
  expect(localeFromCookie("other.trackflow.locale=es")).toBe("en");
  expect(localeFromCookie("")).toBe("en");
});

test("formats numbers, dates and currency for Spain without changing the currency itself", () => {
  expect(formatNumber("es", 12345.6)).toBe("12.345,6");
  expect(
    formatDate("es", "2026-12-08T00:00:00Z", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  ).toBe("8 dic 2026");
  expect(formatCurrency("es", 12.5, "EUR")).toMatch(/^12,50\s€$/);
});

test("known readable auth errors translate while unknown detail remains unchanged", () => {
  const error = new ApiError(401, { detail: "Incorrect email or password" });
  expect(describeError(error, "Fallback", GENERAL_ERROR_COPY).message).toBe("Incorrect email or password");
  expect(describeError(error, "Fallback", GENERAL_ERROR_COPY, "es").message).toBe(
    "El correo o la contraseña no son correctos.",
  );
  expect(localizeApiMessage("Unmapped detail", "es")).toBe("Unmapped detail");
});

test("literal API router detail messages have an entry in both frontends", () => {
  const services = path.resolve(__dirname, "../../../services");
  for (const file of readdirSync(services, { recursive: true, encoding: "utf8" })) {
    if (path.basename(file) !== "router.py") continue;
    const text = readFileSync(path.join(services, file), "utf8");
    for (const [, , message] of text.matchAll(/\bdetail\s*=\s*(["'])([^"'\r\n]+)\1/g)) {
      expect([file, localizeApiMessage(message, "es")]).not.toEqual([file, message]);
      expect(websiteApiMessage(message, "es")).toBe(backofficeApiMessage(message, "es"));
    }
  }
});

test("both apps use the same Spanish chat and auth error copy", () => {
  const { reconnecting: websiteRetry, noAnswer: websiteFailure, ...websiteCopy } = websiteChatCopy.es;
  const { reconnecting: backofficeRetry, noAnswer: backofficeFailure, ...backofficeCopy } = backofficeChatCopy.es;
  expect(websiteCopy).toEqual(backofficeCopy);
  expect(websiteRetry(5)).toBe(backofficeRetry(5));
  expect(websiteFailure()).toBe(backofficeFailure());
  for (const message of [
    "Email is required.",
    "Password is required.",
    "Password must be at least 8 characters.",
    "Passwords do not match.",
    "Address must be 255 characters or fewer.",
  ]) {
    const spanish = websiteApiMessage(message, "es");
    expect(spanish).not.toBe(message);
    expect(backofficeApiMessage(message, "es")).toBe(spanish);
  }
});

test("chat sends the current turn's locale and translates notices by code", () => {
  expect(JSON.parse(frameForInput(initialChatState, "session", "Hola", "es")).data.language).toBe("es");
  expect(JSON.parse(interruptFrame("session", "Hello", "en")).data.language).toBe("en");
  expect(JSON.parse(interruptFrame("session")).data).not.toHaveProperty("language");
  const chat = chatReducer(
    { ...initialChatState, hydrated: true },
    { event: "error", data: { code: "ai_paused", message: "Paused" } },
  );
  expect(chat.noticeCode).toBe("ai_paused");
  expect(localizeChatNotice(chat.notice ?? "", chat.noticeCode, "es")).toBe(
    "Tracky está en pausa. Inténtalo de nuevo más tarde.",
  );
  expect(localizeChatNotice(chat.notice ?? "", chat.noticeCode, "en")).toBe("Paused");
});
