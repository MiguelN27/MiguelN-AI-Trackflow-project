"use client";

import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthField } from "@/components/auth/AuthField";
import { StateMessage } from "@/components/common/StateMessage";
import { isStaff, STAFF_HOME_PATH } from "@/lib/access";
import { emptyLoginFormValues, toFieldErrors, validateLoginForm } from "@/lib/auth";
import {
  DEFAULT_AUTHENTICATED_PATH,
  FORGOT_PASSWORD_PATH,
  hasRegisteredFlag,
  hasResetSuccessFlag,
  sanitizeNextPath,
} from "@/lib/auth-storage";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { fetchCurrentUser, login } from "@/services/auth-service";
import type { FieldErrors, LoginField, LoginFormValues } from "@/types/auth";

const LOGIN_FIELDS: readonly LoginField[] = ["email", "password"];

/**
 * Where to land after signing in. A requested `next` page wins. Otherwise staff
 * go to the candidate tracker and everyone else Home; if the role cannot be
 * read, Home. `next` is read from the URL at submit time rather than through
 * `useSearchParams`, which would force this page behind a Suspense boundary at
 * build time.
 */
async function resolveNextPath(): Promise<string> {
  const requested = sanitizeNextPath(new URLSearchParams(window.location.search).get("next"));
  if (requested) {
    return requested;
  }

  try {
    const user = await fetchCurrentUser();
    return isStaff(user.role) ? STAFF_HOME_PATH : DEFAULT_AUTHENTICATED_PATH;
  } catch {
    return DEFAULT_AUTHENTICATED_PATH;
  }
}

export default function LoginPage() {
  const { locale, t: i18n } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState<LoginFormValues>(emptyLoginFormValues());
  const [errors, setErrors] = useState<FieldErrors<LoginField>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set by the redirect out of `/reset-password`.
  const search = useLocationSearch();
  const showResetSuccess = search !== null && hasResetSuccessFlag(search);
  // Set by `/register` when the account was created but the automatic sign-in failed.
  const showRegistered = search !== null && hasRegisteredFlag(search);

  function updateValues(patch: Partial<LoginFormValues>): void {
    setErrors({});
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateLoginForm(values);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    let isLeaving = false;

    try {
      await login(values);
      isLeaving = true;
      router.replace(await resolveNextPath());
    } catch (loginError) {
      // The API answers a wrong email and a wrong password identically, so the
      // message belongs to the form rather than to either input.
      setErrors(toFieldErrors(loginError, LOGIN_FIELDS));
    } finally {
      // Stays locked only while the page is navigating away, so a second click
      // cannot sign in twice; every other outcome hands the form back.
      if (!isLeaving) {
        setIsSubmitting(false);
      }
    }
  }

  return (
    <AuthCard
      title={i18n.auth.signIn}
      subtitle={i18n.auth.loginSubtitle}
      footer={
        <>
          {i18n.auth.noAccount}{" "}
          <Link href="/register" className="text-link">
            {i18n.auth.createOne}
          </Link>
        </>
      }
    >
      <form className="mt-6 grid gap-4" onSubmit={handleSubmit} noValidate>
        {showResetSuccess ? (
          <StateMessage tone="success">
            {i18n.auth.passwordReset}
          </StateMessage>
        ) : null}

        {showRegistered ? (
          <StateMessage tone="success">
            {i18n.auth.registerSignInFailed}
          </StateMessage>
        ) : null}

        <AuthField
          label={i18n.auth.email}
          type="email"
          autoComplete="email"
          placeholder={i18n.auth.exampleEmail}
          value={values.email}
          onValueChange={(email) => updateValues({ email })}
          error={errors.email}
        />

        <AuthField
          label={i18n.auth.password}
          type="password"
          autoComplete="current-password"
          placeholder={i18n.auth.yourPassword}
          value={values.password}
          onValueChange={(password) => updateValues({ password })}
          error={errors.password}
        />

        <div className="-mt-1 flex justify-end">
          <Link
            href={FORGOT_PASSWORD_PATH}
            className="text-link text-xs"
          >
            {i18n.auth.forgotTitle}
          </Link>
        </div>

        {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary mt-2 min-h-11"
        >
          {isSubmitting ? i18n.auth.signingIn : i18n.auth.signIn}
        </button>
      </form>
    </AuthCard>
  );
}
