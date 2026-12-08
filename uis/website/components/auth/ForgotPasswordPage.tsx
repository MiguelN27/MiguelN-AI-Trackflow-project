"use client";

import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthField } from "@/components/auth/AuthField";
import { StateMessage } from "@/components/common/StateMessage";
import {
  emptyForgotPasswordFormValues,
  toFieldErrors,
  validateForgotPasswordForm,
} from "@/lib/auth";
import { LOGIN_PATH } from "@/lib/auth-storage";
import { requestPasswordReset } from "@/services/auth-service";
import type { FieldErrors, ForgotPasswordField, ForgotPasswordFormValues } from "@/types/auth";

const FORGOT_PASSWORD_FIELDS: readonly ForgotPasswordField[] = ["email"];

/**
 * Shown after every successful submit, whether or not the address has an
 * account. `POST /auth/forgot-password` answers the two cases identically on
 * purpose; wording anything more specific here would hand back the very
 * difference the API withholds.
 */
export default function ForgotPasswordPage() {
  const { locale, t: i18n } = useI18n();
  const [values, setValues] = useState<ForgotPasswordFormValues>(emptyForgotPasswordFormValues());
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordField>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  function updateValues(patch: Partial<ForgotPasswordFormValues>): void {
    setErrors({});
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSent) {
      return;
    }

    const validationErrors = validateForgotPasswordForm(values);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await requestPasswordReset(values);
      // Locked from here on, so an impatient second click cannot queue a
      // second email. A reload is the way to ask for another link.
      setIsSent(true);
    } catch (requestError) {
      // Only a malformed payload or an unreachable API can land here: the route
      // does not fail for an unknown address. Re-enabling the form is therefore
      // safe - it says nothing about whether the address exists.
      setErrors(toFieldErrors(requestError, FORGOT_PASSWORD_FIELDS));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title={i18n.auth.forgotTitle}
      subtitle={i18n.auth.forgotSubtitle}
      footer={
        <>
          {i18n.auth.remembered}{" "}
          <Link href={LOGIN_PATH} className="text-link">
            {i18n.auth.backSignIn}
          </Link>
        </>
      }
    >
      <form className="mt-6 grid gap-4" onSubmit={handleSubmit} noValidate>
        <AuthField
          label={i18n.auth.email}
          type="email"
          autoComplete="email"
          placeholder={i18n.auth.exampleEmail}
          value={values.email}
          onValueChange={(email) => updateValues({ email })}
          error={errors.email}
          disabled={isSent}
        />

        {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}

        {isSent ? (
          <>
            <StateMessage tone="success">{i18n.auth.forgotConfirmation}</StateMessage>
            <p className="text-xs text-[color:var(--ink-muted)]">
              {i18n.auth.noEmail}
            </p>
          </>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting || isSent}
          className="btn-primary mt-2 min-h-11"
        >
          {isSent ? i18n.auth.sent : isSubmitting ? i18n.auth.sending : i18n.auth.sendLink}
        </button>
      </form>
    </AuthCard>
  );
}
