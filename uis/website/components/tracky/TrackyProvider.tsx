"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { chatCopy } from "@/lib/i18n/chat-copy";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { TrackyWidget } from "@/components/tracky/TrackyWidget";
import { useSiteSession } from "@/hooks/useSiteSession";
import {
  type ChatState,
  ChatConnection,
  type ConnectionStatus,
  type ServerEvent,
  chatReducer,
  clearStoredSessionId,
  closeChatSession,
  createChatSession,
  describeChatError,
  frameForInput,
  initialChatState,
  interruptFrame,
  readStoredSessionId,
  storeSessionId,
} from "@/lib/agent-chat";
import { UnauthorizedError } from "@/lib/auth-api-client";
import { handleUnauthorized } from "@/lib/auth-storage";
import { getSiteSession, refreshSiteSession, type SiteSession, subscribeSiteSession } from "@/lib/site-session";
import {
  getServerWidgetState,
  getWidgetState,
  messageProblem,
  normaliseMessage,
  setWidgetState,
  subscribeWidgetState,
  type WidgetState,
} from "@/lib/tracky";

export type Connection = { status: ConnectionStatus; retryInMs?: number };

type TrackyContextValue = {
  /** Who is signed in: chatting needs an account, so a visitor is offered sign-in instead. */
  session: SiteSession;
  chat: ChatState;
  connection: Connection;
  /** A conversation is being opened and cannot take messages yet. */
  starting: boolean;
  /** Why the conversation could not start, in plain words; `retryStart` tries again. */
  startError: string | null;
  retryStart: () => void;
  /** What is typed but not sent yet. Kept here so it survives minimizing and page changes. */
  draft: string;
  setDraft: (draft: string) => void;
  /** Sends `text`: a new question, or a change of question while Tracky answers. Returns why not, or null. */
  send: (text: string) => string | null;
  /** Stops the answer in progress. */
  stop: () => void;
  /** Ends this conversation and starts a fresh one. */
  newConversation: () => void;
  widget: WidgetState;
  /** An answer arrived while no view of the chat was on screen. */
  unread: boolean;
  openWidget: () => void;
  /** Back to the bubble; the conversation is kept. */
  minimizeWidget: () => void;
  /** Back to the bubble and the conversation ends: the next open starts with the greeting. */
  closeWidget: () => void;
  /** The Tracky page is on screen (it shows the same conversation). Returns the release. */
  attachPage: () => () => void;
};

const TrackyContext = createContext<TrackyContextValue | null>(null);

export function useTracky(): TrackyContextValue {
  const value = useContext(TrackyContext);
  if (!value) throw new Error("useTracky must be used inside <TrackyProvider>");
  return value;
}

type Conversation = { sessionId: string | null; chat: ChatState };

/** Events are tagged with their session, so a new conversation never inherits the old one's messages. */
function conversationReducer(state: Conversation, action: { sessionId: string; event: ServerEvent }): Conversation {
  const chat = state.sessionId === action.sessionId ? state.chat : initialChatState;
  return { sessionId: action.sessionId, chat: chatReducer(chat, action.event) };
}


/**
 * Tracky's one conversation for the whole site: the chat widget and the Tracky page are
 * two views of it, so a conversation started in the widget carries on in the page.
 *
 * Nothing is opened for a page view: a conversation is created only when someone signed
 * in opens the chat (each one counts towards the account's message limit), and its socket
 * stays open while the widget is minimized, so an answer can arrive in the background.
 * The conversation id is kept in `localStorage`, so a reload goes back to the same thread.
 */
export function TrackyProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const session = useSiteSession();
  const widget = useSyncExternalStore(subscribeWidgetState, getWidgetState, getServerWidgetState);
  const [pageViews, setPageViews] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(() => readStoredSessionId());
  const [conversation, dispatch] = useReducer(conversationReducer, { sessionId: null, chat: initialChatState });
  const [connection, setConnection] = useState<Connection>({ status: "closed" });
  const [startError, setStartError] = useState<string | null>(null);
  const [startAttempt, setStartAttempt] = useState(0);
  const [draft, setDraft] = useState("");
  const [unread, setUnread] = useState(false);
  const socket = useRef<ChatConnection | null>(null);
  const creating = useRef(false);
  // Bumped whenever the current conversation is dropped, so a late reply about it is ignored.
  const epoch = useRef(0);
  const onScreen = useRef(false);

  const signedIn = session.status === "signed-in";
  const viewing = widget === "open" || pageViews > 0;
  const wantsConversation = signedIn && viewing;
  const keepsConnection = signedIn && (widget !== "closed" || pageViews > 0);
  const chat = conversation.sessionId === sessionId ? conversation.chat : initialChatState;

  useEffect(() => {
    onScreen.current = viewing;
  }, [viewing]);

  /** Lets go of the current conversation locally; the next view that needs one creates it. */
  const forget = useCallback(() => {
    epoch.current += 1;
    clearStoredSessionId();
    setSessionId(null);
    setStartError(null);
  }, []);

  const onUnauthorized = useCallback(() => {
    handleUnauthorized();
    void refreshSiteSession();
  }, []);

  // Signing out (here, in the account pages or in another tab) ends the conversation on this device.
  useEffect(
    () =>
      subscribeSiteSession(() => {
        if (getSiteSession().status === "anonymous") forget();
      }),
    [forget],
  );

  // Open a conversation when a signed-in person opens the chat and none exists yet.
  useEffect(() => {
    if (!wantsConversation || sessionId !== null || startError !== null || creating.current) return;
    creating.current = true;
    const startedIn = epoch.current;
    createChatSession().then(
      (id) => {
        creating.current = false;
        if (epoch.current !== startedIn) {
          // Closed or signed out while it was being created: drop it, and let the effect decide again.
          void closeChatSession(id).catch(() => undefined);
          setStartAttempt((attempt) => attempt + 1);
          return;
        }
        storeSessionId(id);
        setSessionId(id);
      },
      (failure: unknown) => {
        creating.current = false;
        if (failure instanceof UnauthorizedError) {
          void refreshSiteSession();
          return;
        }
        if (epoch.current === startedIn) setStartError(describeChatError(failure));
        else setStartAttempt((attempt) => attempt + 1);
      },
    );
  }, [wantsConversation, sessionId, startError, startAttempt]);

  // One socket for the conversation while anything needs it.
  useEffect(() => {
    if (!keepsConnection || sessionId === null) return;
    const connection = new ChatConnection({
      sessionId,
      onEvent: (event) => {
        dispatch({ sessionId, event });
        if (!onScreen.current && (event.event === "generation_completed" || event.event === "generation_failed")) {
          setUnread(true);
        }
      },
      onStatus: (status, detail) => setConnection({ status, retryInMs: detail.retryInMs }),
      // The server no longer knows this conversation for this account: a new one replaces it.
      onSessionLost: forget,
      onUnauthorized,
    });
    socket.current = connection;
    connection.start();
    return () => {
      connection.stop();
      if (socket.current === connection) socket.current = null;
    };
  }, [keepsConnection, sessionId, forget, onUnauthorized]);

  /** Ends the conversation for good: closed on the server, forgotten here. */
  const endConversation = useCallback(() => {
    const previous = sessionId;
    forget();
    setDraft("");
    if (previous && signedIn) void closeChatSession(previous).catch(() => undefined);
  }, [sessionId, signedIn, forget]);

  // Stable, because the page attaches from an effect.
  const attachPage = useCallback(() => {
    setUnread(false);
    setPageViews((count) => count + 1);
    return () => setPageViews((count) => count - 1);
  }, []);

  const value: TrackyContextValue = {
    session,
    chat,
    connection: keepsConnection && sessionId !== null ? connection : { status: "connecting" },
    starting: wantsConversation && startError === null && !chat.hydrated,
    startError,
    retryStart: () => {
      setStartError(null);
      setStartAttempt((attempt) => attempt + 1);
    },
    draft,
    setDraft,
    send: (text) => {
      const message = normaliseMessage(text);
      if (message === null) return messageProblem(text, locale);
      const current = socket.current;
      if (!current || sessionId === null || !current.send(frameForInput(chat, sessionId, message, locale))) {
        return chatCopy[locale].disconnected;
      }
      return null;
    },
    stop: () => {
      if (sessionId !== null) socket.current?.send(interruptFrame(sessionId, "", locale));
    },
    newConversation: endConversation,
    widget,
    unread,
    openWidget: () => {
      setUnread(false);
      setWidgetState("open");
    },
    minimizeWidget: () => setWidgetState("minimized"),
    closeWidget: () => {
      endConversation();
      setUnread(false);
      setWidgetState("closed");
    },
    attachPage,
  };

  return (
    <TrackyContext.Provider value={value}>
      {children}
      <TrackyWidget />
    </TrackyContext.Provider>
  );
}
