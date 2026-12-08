"use client";

import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthField } from "@/components/auth/AuthField";
import { PageBoard } from "@/components/common/PageBoard";
import { StateMessage } from "@/components/common/StateMessage";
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

  function updateValues(patch: Partial<ChangePasswordFormValues>): void {
    setErrors({});
    setSuccessMessage(null);
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateChangePasswordForm(values);
    if (validationErrors) {
      setErrors(validationErrors);
      setSuccessMessage(null);
      return;
    }

    setIsSaving(true);
    setErrors({});
    setSuccessMessage(null);

    try {
      await changePassword(values);
      // Cleared on success so the new password is not left sitting in the DOM.
      setValues(emptyChangePasswordFormValues());
      setSuccessMessage("Your password has been updated.");
    } catch (changeError) {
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
    <main>
      <PageBoard title={i18n.auth.changePassword}>
        {i18n.auth.changeSubtitle}
      </PageBoard>

      <div className="mx-auto flex w-full max-w-3xl flex-col px-6 py-8 md:px-10 md:py-10">
      <section className="panel p-6 md:p-8">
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

          <p className="text-xs text-[color:var(--ink-muted)]">
            {i18n.auth.cancelResetLinks}
          </p>

          {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}
          {successMessage ? <StateMessage tone="success">{successMessage}</StateMessage> : null}

          <div className="flex items-center justify-between gap-4">
            <Link href="/account/profile" className="text-link text-sm">
              {i18n.auth.backProfile}
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-primary min-h-11"
            >
              {isSaving ? i18n.auth.saving : i18n.auth.updatePassword}
            </button>
          </div>
        </form>
      </section>
      </div>
    </main>
  );
}
