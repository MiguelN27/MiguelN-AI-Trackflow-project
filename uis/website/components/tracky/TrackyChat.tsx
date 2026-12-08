"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/common/Icon";
import { type Connection, useTracky } from "@/components/tracky/TrackyProvider";
import { TrackyMark } from "@/components/tracky/TrackyMark";
import { type ChatMessage, canWrite, isAnswering } from "@/lib/agent-chat";
import { buildLoginUrl } from "@/lib/auth-storage";
import { MAX_MESSAGE_LENGTH, starterQuestions } from "@/lib/tracky";
import { chatCopy, localizeChatNotice } from "@/lib/i18n/chat-copy";
import type { Locale } from "@/lib/i18n/config";

type TrackyChatProps = {
  variant: "page" | "widget";
  /** Put the cursor in the message box as soon as it can take a message (the widget, when opened). */
  autoFocus?: boolean;
};

/**
 * The conversation with Tracky, as the widget and the Tracky page draw it. Both read the
 * same conversation from `TrackyProvider`.
 *
 * Tracky's greeting is always the first bubble. Customers receive each answer in one piece
 * (it is checked before it is shown), so "Tracky is typing…" covers the wait; staff see the
 * answer as it is written. Sending while Tracky answers stops that answer and asks the new
 * question instead.
 */
export function TrackyChat({ variant, autoFocus = false }: TrackyChatProps) {
  const { t: i18n } = useI18n();
  const { session } = useTracky();
  if (session.status === "anonymous") return <SignInPrompt variant={variant} />;
  if (session.status === "unknown") {
    return (
      <ChatFrame variant={variant}>
        <Greeting />
        <li className="text-xs text-[color:var(--ink-muted)]">{i18n.tracky.checkingAccount}</li>
      </ChatFrame>
    );
  }
  return <Conversation variant={variant} autoFocus={autoFocus} />;
}

function Conversation({ variant, autoFocus }: Required<TrackyChatProps>) {
  const { locale, t: i18n } = useI18n();
  const { chat, connection, starting, startError, retryStart, draft, setDraft, send, stop, newConversation } =
    useTracky();
  const [validation, setValidation] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const draftId = useId();
  const hintId = useId();
  const errorId = useId();

  const answering = isAnswering(chat);
  const writable = canWrite(chat);
  const connected = connection.status === "open";
  const last = chat.messages.at(-1);
  const awaitingFirstWord = answering && last?.role === "user";
  const widget = variant === "widget";

  useEffect(() => {
    if (autoFocus && writable) input.current?.focus();
  }, [autoFocus, writable]);

  function submitText(text: string) {
    const problem = send(text);
    setValidation(problem);
    if (problem === null) setDraft("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitText(draft);
  }

  return (
    <div className={`flex min-h-0 flex-col ${widget ? "h-full" : "gap-4"}`}>
      <ChatFrame variant={variant} busy={answering}>
        <Greeting />
        {chat.messages.map((message) => (
          <MessageBubble key={message.message_id} message={message} />
        ))}
        {awaitingFirstWord ? <TypingIndicator /> : null}
        {starting && !startError ? (
          <li className="text-xs text-[color:var(--ink-muted)]">{i18n.tracky.connecting}</li>
        ) : null}
        {writable && chat.messages.length === 0 ? (
          <li>
            <p className="mb-2 text-xs font-semibold text-[color:var(--ink-muted)]">{i18n.tracky.popular}</p>
            <ul className="flex flex-wrap gap-2">
              {starterQuestions(locale).map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={!connected}
                    onClick={() => submitText(question)}
                    className="rounded-full border border-[color:var(--hairline-strong)] bg-[color:var(--surface)] px-3 py-1.5 text-left text-xs font-semibold text-[color:var(--brand-primary)] transition-colors hover:border-[color:var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ) : null}
      </ChatFrame>

      {/* Announced once an answer is finished, never word by word. */}
      <p className="sr-only" aria-live="polite">
        {announcement(chat.messages, locale)}
      </p>

      <div className={widget ? "border-t border-[color:var(--hairline)] bg-[color:var(--surface)] p-3" : ""}>
        {startError ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-red-800">
            <p>{startError}</p>
            <button type="button" onClick={retryStart} className="btn-secondary min-h-9 px-3 py-1.5 text-xs">
              {i18n.tracky.retry}
            </button>
          </div>
        ) : chat.hydrated && chat.sessionStatus === "closed" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-[color:var(--ink-muted)]">{i18n.tracky.ended}</p>
            <button type="button" onClick={newConversation} className="btn-primary min-h-9 px-3 py-1.5 text-xs">
              {i18n.tracky.startNew}
            </button>
          </div>
        ) : chat.hydrated && chat.role === "observer" ? (
          <p className="text-sm text-[color:var(--ink-muted)]">
            {i18n.tracky.observer}
          </p>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-2">
            {chat.notice ? (
              <p role="status" className="text-xs font-semibold text-amber-800">
                {localizeChatNotice(chat.notice, chat.noticeCode, locale)}
              </p>
            ) : null}
            <label htmlFor={draftId} className="sr-only">
              {i18n.tracky.messageTracky}
            </label>
            <div className="flex items-end gap-2">
              <textarea
                ref={input}
                id={draftId}
                name="message"
                rows={widget ? 1 : 2}
                maxLength={MAX_MESSAGE_LENGTH}
                value={draft}
                disabled={!writable}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (validation) setValidation(null);
                }}
                onKeyDown={(event) => {
                  // Enter sends, Shift+Enter starts a new line.
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                aria-describedby={validation ? `${hintId} ${errorId}` : hintId}
                aria-invalid={validation ? true : undefined}
                placeholder={
                  answering ? i18n.tracky.redirectPrompt : i18n.tracky.orderPrompt
                }
                className={`field max-h-40 min-w-0 flex-1 resize-none ${widget ? "text-sm" : ""}`}
              />
              <button
                type="submit"
                disabled={!connected || !writable}
                aria-label={i18n.tracky.send}
                title={i18n.tracky.send}
                className="btn-primary h-10 w-10 shrink-0 p-0"
              >
                <Icon name="send" className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <p id={hintId} className={widget ? "sr-only" : "text-xs text-[color:var(--ink-muted)]"}>
                {i18n.tracky.enterToSend}
              </p>
              {answering ? (
                <button
                  type="button"
                  onClick={stop}
                  disabled={!connected}
                  className="btn-quiet min-h-8 px-2 py-1 text-xs"
                >
                  <Icon name="cross" className="h-3.5 w-3.5" />
                  {i18n.tracky.stopAnswer}
                </button>
              ) : null}
            </div>
            {validation ? (
              <p id={errorId} className="text-xs font-semibold text-red-700">
                {validation}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}

/** The scrolling list of bubbles. Follows the newest message unless the reader scrolled up. */
function ChatFrame({
  variant,
  busy = false,
  children,
}: {
  variant: TrackyChatProps["variant"];
  busy?: boolean;
  children: ReactNode;
}) {
  const { t: i18n } = useI18n();
  const list = useRef<HTMLOListElement>(null);
  const followLatest = useRef(true);

  useEffect(() => {
    const element = list.current;
    if (element && followLatest.current) element.scrollTop = element.scrollHeight;
  });

  return (
    <ol
      ref={list}
      onScroll={(event) => {
        const element = event.currentTarget;
        followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
      }}
      aria-busy={busy}
      aria-label={i18n.tracky.messages}
      className={`flex flex-col gap-3 overflow-y-auto bg-[color:var(--surface-sunk)] p-4 ${
        variant === "widget"
          ? "min-h-0 flex-1"
          : "max-h-[60vh] min-h-[22rem] rounded-[var(--radius-panel)] border border-[color:var(--hairline)]"
      }`}
    >
      {children}
    </ol>
  );
}

function TrackySays({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "interrupted" }) {
  const { t: i18n } = useI18n();
  return (
    <li className="flex items-end gap-2">
      <TrackyMark className="h-7 w-7" />
      <div
        className={`max-w-[85%] rounded-[12px] rounded-bl-[4px] border px-3.5 py-2.5 text-sm leading-relaxed ${
          tone === "interrupted"
            ? "border-dashed border-amber-300 bg-[color:var(--surface)] text-[color:var(--ink-muted)]"
            : "border-[color:var(--hairline)] bg-[color:var(--surface)] text-[color:var(--ink)]"
        }`}
      >
        <span className="sr-only">{i18n.tracky.trackySpeaker} </span>
        {children}
      </div>
    </li>
  );
}

function Greeting() {
  const { locale } = useI18n();
  return (
    <TrackySays>
      <p>{chatCopy[locale].greeting}</p>
    </TrackySays>
  );
}

function TypingIndicator() {
  const { t: i18n } = useI18n();
  return (
    <li className="flex items-end gap-2">
      <TrackyMark className="h-7 w-7" />
      <p className="inline-flex items-center gap-2 rounded-[12px] rounded-bl-[4px] border border-[color:var(--hairline)] bg-[color:var(--surface)] px-3.5 py-2.5 text-xs text-[color:var(--ink-muted)]">
        <span aria-hidden="true" className="inline-flex gap-1">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              style={{ animationDelay: `${delay}ms` }}
              className="h-1.5 w-1.5 animate-bounce rounded-full bg-[color:var(--brand-soft)] motion-reduce:animate-none"
            />
          ))}
        </span>
        {i18n.tracky.typing}
      </p>
    </li>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const { t: i18n } = useI18n();
  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-[12px] rounded-br-[4px] bg-[color:var(--brand-primary)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line text-[color:var(--on-brand)]">
          <span className="sr-only">{i18n.tracky.userSpeaker} </span>
          {message.text}
        </p>
      </li>
    );
  }

  const streaming = message.status === "streaming";
  const interrupted = message.status === "interrupted";
  const failed = message.status === "failed";
  return (
    <TrackySays tone={interrupted ? "interrupted" : "plain"}>
      {message.text ? (
        <p className="whitespace-pre-line">
          {message.text}
          {streaming ? (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-[color:var(--brand-primary)] motion-reduce:animate-none"
            />
          ) : null}
        </p>
      ) : streaming ? (
        <p className="text-[color:var(--ink-muted)]">{i18n.tracky.typing}</p>
      ) : null}
      {interrupted ? (
        <p className="mt-1.5 text-xs font-semibold text-amber-800">
          {message.text ? i18n.tracky.stopped : i18n.tracky.stoppedBefore}
        </p>
      ) : null}
      {failed ? (
        <p className="mt-1.5 font-semibold text-red-700">{message.failure ?? "Tracky could not answer this time."}</p>
      ) : null}
    </TrackySays>
  );
}

function announcement(messages: ChatMessage[], locale: Locale): string {
  const last = messages.at(-1);
  if (!last || last.role !== "assistant") return "";
  if (last.status === "completed") return `Tracky: ${last.text}`;
  if (last.status === "interrupted") return chatCopy[locale].answerStopped;
  if (last.status === "failed") return chatCopy[locale].noAnswer(last.failure);
  return "";
}

/** A visitor: Tracky still says hello, and explains that chatting needs an account. */
function SignInPrompt({ variant }: { variant: TrackyChatProps["variant"] }) {
  const { t: i18n } = useI18n();
  const pathname = usePathname();
  return (
    <div className={`flex min-h-0 flex-col ${variant === "widget" ? "h-full" : "gap-4"}`}>
      <ChatFrame variant={variant}>
        <Greeting />
        <TrackySays>
          <p>{i18n.tracky.signedOut}</p>
        </TrackySays>
      </ChatFrame>
      <div
        className={`flex flex-wrap gap-2 ${variant === "widget" ? "border-t border-[color:var(--hairline)] bg-[color:var(--surface)] p-3" : ""}`}
      >
        <Link href={buildLoginUrl(pathname)} className="btn-primary flex-1">
          {i18n.tracky.signIn}
        </Link>
        <Link href="/register" className="btn-secondary flex-1">
          {i18n.tracky.createAccount}
        </Link>
      </div>
    </div>
  );
}

/** The connection, in words and a coloured dot (the words carry the meaning). */
export function ConnectionPill({ connection, tone = "light" }: { connection: Connection; tone?: "light" | "board" }) {
  const { locale } = useI18n();
  const { label, dot } = describeConnection(connection, locale);
  return (
    <p
      role="status"
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
        tone === "board" ? "text-[#dce6fb]" : "text-[color:var(--ink-muted)]"
      }`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </p>
  );
}

function describeConnection({ status, retryInMs }: Connection, locale: Locale): { label: string; dot: string } {
  const copy = chatCopy[locale];
  switch (status) {
    case "open":
      return { label: copy.online, dot: "bg-emerald-400" };
    case "connecting":
      return { label: copy.connecting, dot: "bg-amber-400" };
    case "reconnecting":
      return {
        label: copy.reconnecting(Math.max(1, Math.ceil((retryInMs ?? 0) / 1000))),
        dot: "bg-amber-400",
      };
    case "closed":
      return { label: copy.offline, dot: "bg-slate-400" };
  }
}
