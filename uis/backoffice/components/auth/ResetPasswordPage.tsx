"use client";

import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthField } from "@/components/auth/AuthField";
import { StateMessage } from "@/components/common/StateMessage";
import { useFlowTelemetry } from "@/hooks/useFlowTelemetry";
import {
  emptyResetPasswordFormValues,
  toFieldErrors,
  validateResetPasswordForm,
} from "@/lib/auth";
import {
  FORGOT_PASSWORD_PATH,
  LOGIN_AFTER_RESET_PATH,
  LOGIN_PATH,
  readResetToken,
} from "@/lib/auth-storage";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { InvalidResetTokenError, resetPassword } from "@/services/auth-service";
import type { FieldErrors, ResetPasswordField, ResetPasswordFormValues } from "@/types/auth";

const RESET_PASSWORD_FIELDS: readonly ResetPasswordField[] = ["newPassword", "confirmPassword"];

/** The API names the field `new_password`; this form calls it `newPassword`. */
const RESET_FIELD_ALIASES: Readonly<Record<string, ResetPasswordField>> = {
  new_password: "newPassword",
};

/**
 * Sets a new password from an emailed link.
 *
 * The token comes off the query string through `useLocationSearch`, which reads
 * it without putting this page behind a Suspense boundary. Until that resolves
 * on the client the page says it is checking, rather than flashing the
 * "link is missing" error at someone whose link is fine.
 */
export default function ResetPasswordPage() {
  const { locale, t: i18n } = useI18n();
  const router = useRouter();
  const search = useLocationSearch();
  const isReadingToken = search === null;
  const token = search === null ? null : readResetToken(search);
  const [values, setValues] = useState<ResetPasswordFormValues>(emptyResetPasswordFormValues());
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordField>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);
  const flow = useFlowTelemetry("password_reset", "reset_password");

  function updateValues(patch: Partial<ResetPasswordFormValues>): void {
    flow.fieldsEdited(patch);
    setErrors({});
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      return;
    }

    const validationErrors = validateResetPasswordForm(values);
    if (validationErrors) {
      flow.validationFailedFields(validationErrors);
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    flow.submitAttempted();
    let isLeaving = false;

    try {
      await resetPassword(token, values.newPassword);
      flow.completed();
      isLeaving = true;
      router.replace(LOGIN_AFTER_RESET_PATH);
    } catch (resetError) {
      flow.submitFailed();
      if (resetError instanceof InvalidResetTokenError) {
        // The token is spent or expired. Resubmitting cannot help, so the form
        // is replaced with a way to start over rather than left to be retried.
        // The message was already passed through `describeError` in the service.
        setRejectionMessage(resetError.message);
      } else {
        setErrors(toFieldErrors(resetError, RESET_PASSWORD_FIELDS, RESET_FIELD_ALIASES));
      }
    } finally {
      if (!isLeaving) {
        setIsSubmitting(false);
      }
    }
  }

  const blockingMessage = rejectionMessage ?? (!isReadingToken && !token ? i18n.auth.resetMissing : null);

  return (
    <AuthCard
      title={i18n.auth.resetTitle}
      subtitle={i18n.auth.resetSubtitle}
      footer={
        <>
          {i18n.auth.knowPassword}{" "}
          <Link href={LOGIN_PATH} className="font-semibold text-[color:var(--brand-primary)] hover:underline">
            {i18n.auth.backSignIn}
          </Link>
        </>
      }
    >
      {isReadingToken ? (
        <StateMessage tone="info" className="mt-6">
          {i18n.auth.checkingReset}
        </StateMessage>
      ) : blockingMessage ? (
        <div className="mt-6 grid gap-4">
          <StateMessage tone="error">{localizeApiMessage(blockingMessage, locale)}</StateMessage>
          <Link
            href={FORGOT_PASSWORD_PATH}
            className="rounded-xl bg-[color:var(--brand-primary)] px-4 py-2.5 text-center text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)]"
          >
            {i18n.auth.newLink}
          </Link>
        </div>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit} noValidate>
          <AuthField
            label={i18n.auth.newPassword}
            type="password"
            autoComplete="new-password"
            placeholder={i18n.auth.minimumPassword}
            value={values.newPassword}
            onValueChange={(newPassword) => updateValues({ newPassword })}
            error={errors.newPassword}
          />

          <AuthField
            label={i18n.auth.confirmNew}
            type="password"
            autoComplete="new-password"
            placeholder={i18n.auth.repeatNew}
            value={values.confirmPassword}
            onValueChange={(confirmPassword) => updateValues({ confirmPassword })}
            error={errors.confirmPassword}
          />

          {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-xl bg-[color:var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? i18n.auth.saving : i18n.auth.setNew}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
