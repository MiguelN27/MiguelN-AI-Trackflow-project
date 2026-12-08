"use client";

import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthField } from "@/components/auth/AuthField";
import { StateMessage } from "@/components/common/StateMessage";
import { useFlowTelemetry } from "@/hooks/useFlowTelemetry";
import {
  emptyChangePasswordFormValues,
  toFieldErrors,
  validateChangePasswordForm,
} from "@/lib/auth";
import { changePassword, IncorrectCurrentPasswordError } from "@/services/auth-service";
import type { ChangePasswordField, ChangePasswordFormValues, FieldErrors } from "@/types/auth";

const CHANGE_PASSWORD_FIELDS: readonly ChangePasswordField[] = [
  "currentPassword",
  "newPassword",
  "confirmPassword",
];

/** The API speaks snake_case; this form speaks camelCase. */
const CHANGE_FIELD_ALIASES: Readonly<Record<string, ChangePasswordField>> = {
  current_password: "currentPassword",
  new_password: "newPassword",
};

/**
 * Changes the password of the signed-in account.
 *
 * The current password is required on top of the session: holding a token is
 * not enough, so a browser left open on a shared machine cannot be used to take
 * the account over. The confirmation field never reaches the API - it is
 * checked here, before any request is made.
 */
export default function ChangePasswordPage() {
  const { locale, t: i18n } = useI18n();
  const [values, setValues] = useState<ChangePasswordFormValues>(emptyChangePasswordFormValues());
  const [errors, setErrors] = useState<FieldErrors<ChangePasswordField>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const flow = useFlowTelemetry("password_change", "account_change_password");

  function updateValues(patch: Partial<ChangePasswordFormValues>): void {
    flow.fieldsEdited(patch);
    setErrors({});
    setSuccessMessage(null);
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateChangePasswordForm(values);
    if (validationErrors) {
      flow.validationFailedFields(validationErrors);
      setErrors(validationErrors);
      setSuccessMessage(null);
      return;
    }

    setIsSaving(true);
    setErrors({});
    setSuccessMessage(null);
    flow.submitAttempted();

    try {
      await changePassword(values);
      flow.completed();
      // Cleared on success so the new password is not left sitting in the DOM.
      setValues(emptyChangePasswordFormValues());
      setSuccessMessage("Your password has been updated.");
    } catch (changeError) {
      flow.submitFailed();
      if (changeError instanceof IncorrectCurrentPasswordError) {
        setErrors({ currentPassword: changeError.message });
      } else {
        setErrors(toFieldErrors(changeError, CHANGE_PASSWORD_FIELDS, CHANGE_FIELD_ALIASES));
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col px-6 py-10 md:px-10 md:py-14">
      <header>
        <h1 className="text-2xl font-semibold text-[color:var(--foreground)] md:text-3xl">{i18n.auth.changePassword}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {i18n.auth.changeSubtitle}
        </p>
      </header>

      <section className="mt-8 rounded-3xl border border-[color:var(--border-soft)] bg-[color:var(--surface)]/90 p-6 shadow-[0_24px_90px_rgba(37,99,235,0.1)] backdrop-blur md:p-8">
        <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
          <AuthField
            label={i18n.auth.currentPassword}
            type="password"
            autoComplete="current-password"
            placeholder={i18n.auth.yourCurrentPassword}
            value={values.currentPassword}
            onValueChange={(currentPassword) => updateValues({ currentPassword })}
            error={errors.currentPassword}
          />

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

          <p className="text-xs text-slate-600">
            {i18n.auth.cancelResetLinks}
          </p>

          {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}
          {successMessage ? <StateMessage tone="success">{successMessage}</StateMessage> : null}

          <div className="flex items-center justify-between gap-4">
            <Link href="/account/profile" className="text-sm font-medium text-[color:var(--brand-primary)] hover:underline">
              {i18n.auth.backProfile}
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-[color:var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? i18n.auth.saving : i18n.auth.updatePassword}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
