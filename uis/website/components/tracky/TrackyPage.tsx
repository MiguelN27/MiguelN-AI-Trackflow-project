"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { useEffect } from "react";
import { PageBoard } from "@/components/common/PageBoard";
import { ConnectionPill, TrackyChat } from "@/components/tracky/TrackyChat";
import { useTracky } from "@/components/tracky/TrackyProvider";

/**
 * Tracky in a full page: the same conversation as the chat widget (which hides here),
 * with room to read longer answers.
 */
export function TrackyPage() {
  const { t: i18n } = useI18n();
  const { attachPage, connection, newConversation, starting } = useTracky();

  useEffect(() => attachPage(), [attachPage]);

  return (
    <main>
      <PageBoard title="Tracky">
        {i18n.tracky.pageDescription}
      </PageBoard>

      <section aria-label={i18n.tracky.withTracky} className="mx-auto w-full max-w-3xl px-6 py-8 md:px-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <ConnectionPill connection={connection} />
          <button type="button" onClick={newConversation} disabled={starting} className="btn-secondary">
            {i18n.tracky.newConversation}
          </button>
        </div>
        <TrackyChat variant="page" />
        <p className="mt-4 text-xs text-[color:var(--ink-muted)]">
          {i18n.tracky.aiNotice}
        </p>
      </section>
    </main>
  );
}
