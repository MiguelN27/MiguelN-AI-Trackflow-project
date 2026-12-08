"use client";

import { rfpLabel } from "@/lib/rfp";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { Fragment, type ReactNode } from "react";
import { ApprovalControl } from "@/components/rfp/ApprovalControl";
import {
  sectionStatusLine,
  stageLabel,
  type RfpEvaluation,
  type RfpSection,
} from "@/lib/rfp";

const cardClass =
  "rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 shadow-[0_12px_32px_-24px_rgba(37,99,235,0.35)]";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-slate-500";

// --- The draft, as it goes to approval ------------------------------------------------

type Block =
  | { kind: "heading"; text: string; level: number }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; header: string[]; rows: string[][]; caption: string };

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

/**
 * The section's (or the final document's) Markdown as blocks. The pipeline
 * writes a fixed, small subset (`proposal/render.py`, `approval/document.py`):
 * headings, paragraphs, "- " lists, pipe tables and `**bold**`. It is rendered
 * as React elements, never as HTML.
 */
export function parseSectionMarkdown(markdown: string): Block[] {
  const blocks: Block[] = [];
  const lines = markdown.split("\n").map((line) => line.trim());
  let heading = "";
  let index = 0;
  // The run of consecutive lines starting with `prefix`, from `index` on.
  const run = (prefix: string): string[] => {
    const found: string[] = [];
    while (index < lines.length && lines[index].startsWith(prefix)) {
      found.push(lines[index]);
      index += 1;
    }
    return found;
  };
  while (index < lines.length) {
    const line = lines[index];
    if (!line) {
      index += 1;
    } else if (line.startsWith("#")) {
      heading = line.replace(/^#+\s*/, "");
      blocks.push({ kind: "heading", text: heading, level: /^#+/.exec(line)?.[0].length ?? 1 });
      index += 1;
    } else if (line.startsWith("|")) {
      const [header = "", , ...rows] = run("|");
      blocks.push({ kind: "table", header: cells(header), rows: rows.map(cells), caption: heading });
    } else if (line.startsWith("- ")) {
      blocks.push({ kind: "list", items: run("- ").map((item) => item.slice(2)) });
    } else {
      blocks.push({ kind: "paragraph", text: line });
      index += 1;
    }
  }
  return blocks;
}

/** `**bold**` inside a line, as <strong>; everything else stays text. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>,
      )}
    </>
  );
}

const HEADING_TAGS = ["h3", "h4", "h5", "h6"] as const;

/**
 * Blocks as React elements. `headingBase`: the HTML level of a `#` heading
 * (null = every heading as an h5, as in a section card).
 */
export function MarkdownBlocks({ blocks, label, headingBase = null }: { blocks: Block[]; label: string; headingBase?: number | null }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        const key = `${block.kind}-${index}`;
        if (block.kind === "heading") {
          const level = headingBase === null ? 5 : Math.min(headingBase + block.level - 1, 6);
          const Tag = HEADING_TAGS[Math.max(level - 3, 0)];
          const size = level <= 3 ? "text-lg" : level === 4 ? "text-base" : "text-sm";
          return (
            <Tag key={key} className={`pt-2 font-semibold ${size}`}>
              {block.text}
            </Tag>
          );
        }
        if (block.kind === "paragraph") {
          return (
            <p key={key}>
              <Inline text={block.text} />
            </p>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={key} className="list-disc space-y-1 pl-5">
              {block.items.map((item) => (
                <li key={item}>
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <div key={key} className="overflow-x-auto">
            <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                {label}: {block.caption}
              </caption>
              <thead>
                <tr className="border-b border-[color:var(--border-soft)]">
                  {block.header.map((cell) => (
                    <th key={cell} scope="col" className="py-1.5 pr-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={`${key}-${rowIndex}`} className="border-b border-[color:var(--border-soft)] last:border-0">
                    {row.map((cell, cellIndex) => (
                      <td key={`${cellIndex}-${cell}`} className="py-1.5 pr-3 align-top tabular-nums">
                        <Inline text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

function DraftDocument({ markdown, label }: { markdown: string; label: string }) {
  // The title and its "For approval by ..." line are already in the card's header.
  const blocks = parseSectionMarkdown(markdown).filter(
    (block, index) =>
      !(index === 0 && block.kind === "heading") &&
      !(index === 1 && block.kind === "paragraph" && block.text.startsWith("For approval by")),
  );
  return <MarkdownBlocks blocks={blocks} label={label} />;
}

// --- The three checks ---------------------------------------------------------------------

function Verdict({ pass }: { pass: boolean }) {
  const { t } = useI18n();
  return pass ? (
    <span className="font-semibold text-emerald-800">{t.rfp.checks.passed}</span>
  ) : (
    <span className="font-semibold text-red-700">{t.rfp.checks.failed}</span>
  );
}

function Checks({ evaluation }: { evaluation: RfpEvaluation }) {
  const { locale, t, format } = useI18n();
  const copy = t.rfp.checks;
  const number = (value: number | null) => value === null ? "-" : format.number(value);
  const { readability, relevance, compliance } = evaluation;
  const details = readability.details;
  const rows: [string, boolean, ReactNode][] = [
    [
      copy.readability,
      readability.pass,
      details.scored === false ? (
        details.note ?? copy.notScored
      ) : (
        copy.readabilitySummary(number(readability.score ?? null), number(details.min_ease ?? 30), number(details.flesch_kincaid_grade ?? null), number(details.max_grade ?? 14))
      ),
    ],
    [
      copy.relevance,
      relevance.pass,
      relevance.pass ? (
        copy.covered(format.number(relevance.covered_aspects.length))
      ) : (
        <ul className="list-disc space-y-1 pl-5">
          {relevance.missing_aspects.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    ],
    [
      copy.compliance,
      compliance.pass,
      compliance.pass ? (
        copy.compliant(format.number(compliance.checked_rule_ids.length))
      ) : (
        <ul className="list-disc space-y-1 pl-5">
          {compliance.violations.map((violation, index) => (
            <li key={`${violation.rule_id}-${index}`}>
              <span className="font-semibold">{rfpLabel("rules", violation.rule_id, locale)}:</span>{" "}
              {violation.message}
              {violation.quote ? <span className="block text-xs italic text-slate-600">“{violation.quote}”</span> : null}
            </li>
          ))}
        </ul>
      ),
    ],
  ];
  return (
    <dl className="mt-3 space-y-3 text-sm">
      {rows.map(([label, pass, body]) => (
        <div key={label} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
          <dt>
            <span className="block font-semibold">{label}</span>
            <Verdict pass={pass} />
          </dt>
          <dd className="leading-relaxed">{body}</dd>
        </div>
      ))}
    </dl>
  );
}

// --- The card ----------------------------------------------------------------------------------

function cardTitle(section: RfpSection): string {
  if (section.approval_status === "approved") return `Approved by ${section.approver ?? section.owner}`;
  if (section.approval_status === "rejected") return `Rejected: ${section.department_name}`;
  return `For approval by ${section.owner}`;
}

/** One department's section of the proposal: the draft, its checks, and its owner's approval. */
export function ProposalSectionCard({
  section,
  currentStage,
  ticketId,
  onDecided,
}: {
  section: RfpSection;
  currentStage: string | null;
  ticketId?: string;
  onDecided?: () => void;
}) {
  const { locale, t, format } = useI18n();
  const copy = t.rfp.checks;
  const department = rfpLabel("departments", section.department_id, locale);
  const headingId = `draft-${section.department_id}`;
  const evaluation = section.evaluation;
  const inLoop = section.draft_status === "drafting" || section.draft_status === "under_evaluation" || section.draft_status === "pending";
  const working = inLoop && currentStage?.includes(`:${section.department_id}`) ? stageLabel(currentStage, locale) : null;
  return (
    // min-w-0: a grid item, so its wide tables scroll inside it instead of widening the page.
    <article aria-labelledby={headingId} className={`${cardClass} min-w-0`}>
      <p className={labelClass}>{department}</p>
      <h3 id={headingId} className="mt-1 text-lg font-semibold">
        {cardTitle(section)}
      </h3>
      <p className="mt-1 text-sm">
        <span className={section.needs_human_review ? "font-semibold text-orange-700" : section.draft_status === "passed" ? "font-semibold text-emerald-800" : section.draft_status === "failed" ? "font-semibold text-red-700" : "text-slate-700"}>
          {sectionStatusLine(section, locale)}
        </span>
        {section.approval_status ? (
          <span className="text-slate-600"> · {rfpLabel("approvalStatuses", section.approval_status, locale)}</span>
        ) : null}
      </p>
      {section.is_sla_section ? (
        <p className="mt-1 text-xs text-slate-600">{copy.sla}</p>
      ) : null}
      {working ? (
        <p className="mt-2 text-sm text-[color:var(--brand-primary)]" role="status">
          {copy.processing(working)}
        </p>
      ) : null}

      {section.needs_human_review && evaluation ? (
        <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          <p className="font-semibold">
            {copy.reviewNeeded(section.draft_iterations, section.owner)}
          </p>
          {section.review_note ? <p className="mt-1">{section.review_note}</p> : null}
          {evaluation.feedback_for_generator ? (
            <>
              <p className="mt-2 font-semibold">{copy.feedback}</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                {evaluation.feedback_for_generator.split("\n").map((line) => (
                  <li key={line}>{line.replace(/^\d+\.\s*/, "")}</li>
                ))}
              </ol>
            </>
          ) : null}
        </div>
      ) : null}

      {evaluation ? (
        <section aria-label={copy.label(department)} className="mt-4">
          <h4 className="text-sm font-semibold">
            {copy.review(section.review_rounds, evaluation.iteration)}
          </h4>
          <Checks evaluation={evaluation} />
        </section>
      ) : null}

      {section.draft_content ? (
        <details className="mt-4" open={section.draft_status === "passed" || section.needs_human_review}>
          <summary className="cursor-pointer text-sm font-semibold text-[color:var(--brand-primary)]">
            {section.draft_status === "passed" || section.needs_human_review ? copy.draft : copy.draftSoFar}
          </summary>
          <div className="mt-3">
            <DraftDocument markdown={section.draft_content} label={section.department_name} />
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer text-xs font-semibold text-slate-600">{copy.markdown}</summary>
            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-100 p-3 text-xs text-slate-700">
              {section.draft_content}
            </pre>
          </details>
        </details>
      ) : null}
      {section.guard_notes.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-600">
            {copy.removed(format.number(section.guard_notes.length))}
          </summary>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-600">
            {section.guard_notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {ticketId && onDecided && section.approval_status ? (
        <ApprovalControl ticketId={ticketId} section={section} onDecided={onDecided} />
      ) : null}
    </article>
  );
}
