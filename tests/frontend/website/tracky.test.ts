/**
 * Tracky on the website (`lib/tracky.ts`): what may be sent, where the bubble shows,
 * and the widget's state, remembered per tab so it survives a reload and the trip
 * through sign-in. The chat protocol itself is covered by `shared/agent-chat.test.ts`.
 */
import {
  getServerWidgetState,
  getWidgetState,
  MAX_MESSAGE_LENGTH,
  messageProblem,
  normaliseMessage,
  resetWidgetState,
  setWidgetState,
  showsTrackyBubble,
  STARTER_QUESTIONS,
  subscribeWidgetState,
  TRACKY_GREETING,
  WIDGET_STORAGE_KEY,
} from "@/lib/tracky";

import { installBrowser, removeBrowser } from "../shared/support/browser";

/** `installBrowser` gives `localStorage`; the widget uses `sessionStorage`. */
function installSessionStorage(blocked = false): Map<string, string> {
  const items = new Map<string, string>();
  Object.defineProperty(window, "sessionStorage", {
    configurable: true,
    get() {
      if (blocked) throw new DOMException("The operation is insecure.", "SecurityError");
      return {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => void items.set(key, String(value)),
        removeItem: (key: string) => void items.delete(key),
      };
    },
  });
  return items;
}

describe("what Tracky says first", () => {
  it("greets by name", () => {
    expect(TRACKY_GREETING).toBe("Hi, I'm Tracky! How can I help you today?");
  });

  it("offers the questions customers ask most", () => {
    expect(STARTER_QUESTIONS).toEqual([
      "Where is my order?",
      "How do I return an item?",
      "How long does delivery take?",
      "My parcel is lost, what can I do?",
    ]);
    for (const question of STARTER_QUESTIONS) expect(normaliseMessage(question)).toBe(question);
  });
});

describe("a message", () => {
  it("is trimmed before it is sent", () => {
    expect(normaliseMessage("  where is order 1042?\n")).toBe("where is order 1042?");
  });

  it("must have text, and at most the API's limit", () => {
    expect(normaliseMessage("   ")).toBeNull();
    expect(normaliseMessage("a".repeat(MAX_MESSAGE_LENGTH))).toHaveLength(MAX_MESSAGE_LENGTH);
    expect(normaliseMessage("a".repeat(MAX_MESSAGE_LENGTH + 1))).toBeNull();
  });

  it("says in plain words why it cannot be sent", () => {
    expect(messageProblem(" ")).toBe("Type a message first.");
    expect(messageProblem("a".repeat(MAX_MESSAGE_LENGTH + 1))).toBe("Keep the message under 1,000 characters.");
  });
});

describe("the bubble", () => {
  it.each(["/", "/account/profile", "/candidates", "/candidates/42", null])("shows on %s", (path) => {
    expect(showsTrackyBubble(path)).toBe(true);
  });

  it.each(["/tracky", "/login", "/register", "/forgot-password", "/reset-password"])(
    "stays out of the way on %s",
    (path) => {
      expect(showsTrackyBubble(path)).toBe(false);
    },
  );

  it("is not fooled by a page that only starts with the same letters", () => {
    expect(showsTrackyBubble("/trackyard")).toBe(true);
    expect(showsTrackyBubble("/login-help")).toBe(true);
  });
});

describe("the widget's state", () => {
  afterEach(() => {
    resetWidgetState();
    removeBrowser();
  });

  it("is closed in a server render", () => {
    expect(getServerWidgetState()).toBe("closed");
    expect(getWidgetState()).toBe("closed");
  });

  it("is remembered for the tab and told to every view", () => {
    installBrowser();
    const stored = installSessionStorage();
    const listener = jest.fn();
    const unsubscribe = subscribeWidgetState(listener);

    setWidgetState("open");
    expect(getWidgetState()).toBe("open");
    expect(stored.get(WIDGET_STORAGE_KEY)).toBe("open");
    expect(listener).toHaveBeenCalledTimes(1);

    setWidgetState("open");
    expect(listener).toHaveBeenCalledTimes(1);

    setWidgetState("minimized");
    resetWidgetState(); // a reload
    expect(getWidgetState()).toBe("minimized");

    setWidgetState("closed");
    expect(stored.has(WIDGET_STORAGE_KEY)).toBe(false);
    unsubscribe();
    setWidgetState("open");
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("ignores anything unexpected in storage", () => {
    installBrowser();
    installSessionStorage().set(WIDGET_STORAGE_KEY, "maximized");
    expect(getWidgetState()).toBe("closed");
  });

  it("still works when storage is blocked, it just forgets on reload", () => {
    installBrowser();
    installSessionStorage(true);
    setWidgetState("open");
    expect(getWidgetState()).toBe("open");
    resetWidgetState();
    expect(getWidgetState()).toBe("closed");
  });
});
