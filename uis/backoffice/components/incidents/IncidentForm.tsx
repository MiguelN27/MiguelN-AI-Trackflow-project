"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { StateMessage } from "@/components/common/StateMessage";
import { IncidentField, controlClassName } from "@/components/incidents/IncidentField";
import { useFlowTelemetry } from "@/hooks/useFlowTelemetry";
import { INCIDENT_ERROR_COPY, describeError } from "@/lib/friendly-error";
import {
  buildIncidentPayload,
  describeOrigin,
  emptyIncidentFormValues,
  formatBranchLabel,
  formatCategoryLabel,
  formatOriginLabel,
  formatStatusLabel,
  hasFieldErrors,
  isIncidentBranch,
  isIncidentCategory,
  isIncidentOrigin,
  isIncidentStatus,
  validateIncidentForm,
} from "@/lib/incident";
import { createIncident } from "@/services/incidents-service";
import {
  DESCRIPTION_MAX_LENGTH,
  INCIDENT_BRANCHES,
  INCIDENT_CATEGORIES,
  INCIDENT_ORIGINS,
  INCIDENT_STATUSES,
  TITLE_MAX_LENGTH,
  type IncidentCreated,
  type IncidentFieldErrors,
  type IncidentFormField,
  type IncidentFormValues,
} from "@/types/incident";
import Link from "next/link";
import { useState, type FormEvent } from "react";

type IncidentFormProps = {
  /** Called after a successful insert, with the row the API returned. */
  onCreated?: (incident: IncidentCreated) => void;
};

/** The API's `field` values are the form's own field names, so no alias map is needed. */
function toIncidentFieldErrors(fieldErrors: Record<string, string>): IncidentFieldErrors {
  const known: IncidentFormField[] = ["title", "description", "category", "status", "origin", "branch"];
  const mapped: IncidentFieldErrors = {};

  for (const field of known) {
    const message = fieldErrors[field];
    if (message) {
      mapped[field] = message;
    }
  }

  return mapped;
}

export function IncidentForm({ onCreated }: IncidentFormProps) {
  const { locale, t: i18n } = useI18n();
  const [values, setValues] = useState<IncidentFormValues>(emptyIncidentFormValues());
  const [fieldErrors, setFieldErrors] = useState<IncidentFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<IncidentCreated | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const flow = useFlowTelemetry("incident_report", "incident_new");

  // The reminder the CONTEXT asks for: a report filed *from* a facility needs
  // to name that facility, not fall back to Central.
  const emphasiseBranch = values.origin === "branch";

  function updateValues(patch: Partial<IncidentFormValues>): void {
    flow.fieldsEdited(patch);
    setValues((current) => ({ ...current, ...patch }));

    // Clear only the messages for the fields being edited. Leaving the others
    // in place means a form with three problems does not lose two of them the
    // moment the first is touched.
    setFieldErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch) as IncidentFormField[]) {
        delete next[key];
      }
      return next;
    });
    setFormError(null);
    setConfirmation(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    // Guards a second submit from a double tap or an Enter key while the first
    // request is still open, which `disabled` alone does not cover.
    if (isSubmitting) {
      return;
    }

    const validation = validateIncidentForm(values);
    if (hasFieldErrors(validation)) {
      flow.validationFailedFields(validation);
      setFieldErrors(validation);
      setFormError(i18n.modules.pleaseFix);
      setConfirmation(null);
      return;
    }

    setIsSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    setConfirmation(null);
    flow.submitAttempted();

    try {
      const created = await createIncident(buildIncidentPayload(values));
      flow.completed();

      setValues(emptyIncidentFormValues());
      setConfirmation(created);
      onCreated?.(created);
    } catch (submitError) {
      flow.submitFailed();
      const described = describeError(
        submitError,
        i18n.modules.pleaseFix,
        INCIDENT_ERROR_COPY,
      );

      setFieldErrors(toIncidentFieldErrors(described.fieldErrors));
      setFormError(described.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="grid gap-5 md:grid-cols-2" onSubmit={handleSubmit} noValidate>
      <IncidentField
        label={i18n.modules.title}
        required
        error={fieldErrors.title}
        hint={`A short summary. Up to ${TITLE_MAX_LENGTH} characters.`}
        className="md:col-span-2"
      >
        {(control) => (
          <input
            {...control}
            type="text"
            value={values.title}
            onChange={(event) => updateValues({ title: event.target.value })}
            maxLength={TITLE_MAX_LENGTH}
            autoComplete="off"
            placeholder={i18n.incidents.sampleTitle}
            className={controlClassName(Boolean(fieldErrors.title))}
          />
        )}
      </IncidentField>

      <IncidentField
        label={i18n.modules.description}
        required
        error={fieldErrors.description}
        hint="What happened, where, and anything the assigned team will need."
        className="md:col-span-2"
      >
        {(control) => (
          <textarea
            {...control}
            value={values.description}
            onChange={(event) => updateValues({ description: event.target.value })}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={4}
            placeholder={i18n.incidents.sampleDescription}
            className={controlClassName(Boolean(fieldErrors.description))}
          />
        )}
      </IncidentField>

      <IncidentField label={i18n.modules.category} required error={fieldErrors.category}>
        {(control) => (
          <select
            {...control}
            value={values.category}
            onChange={(event) => {
              const next = event.target.value;
              updateValues({ category: next === "" || isIncidentCategory(next) ? next : "" });
            }}
            className={controlClassName(Boolean(fieldErrors.category))}
          >
            <option value="">{i18n.modules.selectCategory}</option>
            {INCIDENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategoryLabel(category, locale)}
              </option>
            ))}
          </select>
        )}
      </IncidentField>

      <IncidentField
        label={i18n.modules.origin}
        required
        error={fieldErrors.origin}
        hint={values.origin ? describeOrigin(values.origin, locale) : "Who noticed this."}
      >
        {(control) => (
          <select
            {...control}
            value={values.origin}
            onChange={(event) => {
              const next = event.target.value;
              updateValues({ origin: next === "" || isIncidentOrigin(next) ? next : "" });
            }}
            className={controlClassName(Boolean(fieldErrors.origin))}
          >
            <option value="">{i18n.modules.selectOrigin}</option>
            {INCIDENT_ORIGINS.map((origin) => (
              <option key={origin} value={origin}>
                {formatOriginLabel(origin, locale)}
              </option>
            ))}
          </select>
        )}
      </IncidentField>

      {/*
        Always rendered and always required, whatever the origin. The emphasis
        appears once the origin is `branch`; it never gates the field.
      */}
      <IncidentField
        label={i18n.modules.branch}
        required
        error={fieldErrors.branch}
        emphasis={
          emphasiseBranch
            ? "You are reporting from a specific location - pick the facility this came from."
            : undefined
        }
        hint="Use Central when the incident belongs to no single facility."
        className="md:col-span-2"
      >
        {(control) => (
          <select
            {...control}
            value={values.branch}
            onChange={(event) => {
              const next = event.target.value;
              updateValues({ branch: next === "" || isIncidentBranch(next) ? next : "" });
            }}
            className={controlClassName(Boolean(fieldErrors.branch))}
          >
            <option value="">{i18n.modules.selectBranch}</option>
            {INCIDENT_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>
                {formatBranchLabel(branch, locale)}
              </option>
            ))}
          </select>
        )}
      </IncidentField>

      <IncidentField
        label={i18n.modules.status}
        required
        error={fieldErrors.status}
        hint="New reports are Open. Change this only if the incident is already being handled or is already closed."
        className="md:col-span-2"
      >
        {(control) => (
          <select
            {...control}
            value={values.status}
            onChange={(event) => {
              const next = event.target.value;
              if (isIncidentStatus(next)) {
                updateValues({ status: next });
              }
            }}
            className={controlClassName(Boolean(fieldErrors.status))}
          >
            {INCIDENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatStatusLabel(status, locale)}
              </option>
            ))}
          </select>
        )}
      </IncidentField>

      <p className="text-xs text-slate-500 md:col-span-2">
        {i18n.incidents.timestamps}
      </p>

      {/*
        `aria-live` so a screen reader announces the outcome without the focus
        having to move: on a phone or a terminal the message can be off-screen.
      */}
      <div aria-live="polite" className="md:col-span-2">
        {formError ? <StateMessage tone="error">{formError}</StateMessage> : null}

        {confirmation ? (
          <StateMessage tone="success">
            <p className="font-semibold">{i18n.modules.incidentCreated}</p>
            <p className="mt-1">
              {i18n.incidents.filed(
                confirmation.title,
                formatStatusLabel(confirmation.status, locale),
                formatBranchLabel(confirmation.branch, locale),
              )}
            </p>
            <p className="mt-1 font-mono text-xs break-all">
              {i18n.modules.reference}{" "}
              <Link
                href={`/incidents/${encodeURIComponent(confirmation.id)}`}
                className="font-semibold underline underline-offset-4"
              >
                {confirmation.id}
              </Link>
            </p>
            <p className="mt-2">
              {i18n.incidents.nextReport}{" "}
              <Link href="/incidents" className="font-semibold underline underline-offset-4">
                {i18n.incidents.openList}
              </Link>
              .
            </p>
          </StateMessage>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 md:col-span-2">
        <Link
          href="/incidents"
          className="rounded-xl border border-[color:var(--border-soft)] px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-[color:var(--brand-primary)]/5"
        >
          {i18n.modules.backList}
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[color:var(--brand-primary)] px-6 py-3 text-base font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--on-brand)]/40 border-t-[color:var(--on-brand)]"
              />
              {i18n.modules.registering}
            </>
          ) : (
            "Register incident"
          )}
        </button>
      </div>
    </form>
  );
}
