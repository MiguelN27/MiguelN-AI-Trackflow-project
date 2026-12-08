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
import { ApiError } from "@/lib/api-client";
import { GENERAL_ERROR_COPY, describeError } from "@/lib/friendly-error";
import {
  emptyRegisterFormValues,
  MIN_PASSWORD_LENGTH,
  toFieldErrors,
  validateRegisterForm,
} from "@/lib/auth";
import { buildLoginAfterRegisterUrl, DEFAULT_AUTHENTICATED_PATH, LOGIN_PATH } from "@/lib/auth-storage";
import { PostRegistrationLoginError, register } from "@/services/auth-service";
import type { FieldErrors, RegisterField, RegisterFormValues } from "@/types/auth";

/** The inputs the API can name in a 422. `confirmPassword` is client-only. */
const REGISTER_FIELDS: readonly RegisterField[] = ["email", "password", "name", "phone", "address"];

export default function RegisterPage() {
  const { locale, t: i18n } = useI18n();
  const router = useRouter();
  const [values, setValues] = useState<RegisterFormValues>(emptyRegisterFormValues());
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const flow = useFlowTelemetry("registration", "register");

  function updateValues(patch: Partial<RegisterFormValues>): void {
    flow.fieldsEdited(patch);
    setErrors({});
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateRegisterForm(values);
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
      await register(values);
      flow.completed();
      isLeaving = true;
      router.replace(DEFAULT_AUTHENTICATED_PATH);
    } catch (registerError) {
      if (registerError instanceof PostRegistrationLoginError) {
        // The account exists; only the automatic sign-in failed. The login page
        // says so, so the user does not try to register a second time.
        console.error(registerError);
        flow.completed();
        isLeaving = true;
        router.replace(buildLoginAfterRegisterUrl(DEFAULT_AUTHENTICATED_PATH));
        return;
      }

      flow.submitFailed();
      if (registerError instanceof ApiError && registerError.status === 409) {
        // `POST /users` reports a taken email as a plain-string 409 detail.
        setErrors({
          email: describeError(
            registerError,
            i18n.auth.duplicateAccount,
            GENERAL_ERROR_COPY,
          ).message,
        });
      } else {
        setErrors(toFieldErrors(registerError, REGISTER_FIELDS));
      }
    } finally {
      if (!isLeaving) {
        setIsSubmitting(false);
      }
    }
  }

  return (
    <AuthCard
      title={i18n.auth.registerTitle}
      subtitle={i18n.auth.registerSubtitle}
      footer={
        <>
          {i18n.auth.alreadyRegistered}{" "}
          <Link href={LOGIN_PATH} className="font-semibold text-[color:var(--brand-primary)] hover:underline">
            {i18n.auth.signIn}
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
        />

        <AuthField
          label={i18n.auth.password}
          type="password"
          autoComplete="new-password"
          placeholder={i18n.auth.minimumPassword}
          hint={`Minimum ${MIN_PASSWORD_LENGTH} characters.`}
          value={values.password}
          onValueChange={(password) => updateValues({ password })}
          error={errors.password}
        />

        <AuthField
          label={i18n.auth.confirmPassword}
          type="password"
          autoComplete="new-password"
          placeholder={i18n.auth.repeat}
          value={values.confirmPassword}
          onValueChange={(confirmPassword) => updateValues({ confirmPassword })}
          error={errors.confirmPassword}
        />

        <fieldset className="mt-2 grid gap-4 rounded-2xl border border-dashed border-[color:var(--border-soft)] p-4">
          <legend className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {i18n.auth.optionalProfile}
          </legend>

          <AuthField
            label={i18n.auth.fullName}
            autoComplete="name"
            placeholder="Ana Whitfield"
            value={values.name}
            onValueChange={(name) => updateValues({ name })}
            error={errors.name}
          />

          <AuthField
            label={i18n.auth.phone}
            type="tel"
            autoComplete="tel"
            placeholder="+34 600 000 000"
            value={values.phone}
            onValueChange={(phone) => updateValues({ phone })}
            error={errors.phone}
          />

          <AuthField
            label={i18n.auth.address}
            autoComplete="street-address"
            placeholder="Calle Ejemplo 1, Zaragoza"
            value={values.address}
            onValueChange={(address) => updateValues({ address })}
            error={errors.address}
          />
        </fieldset>

        {errors.form ? <StateMessage tone="error">{localizeApiMessage(errors.form, locale)}</StateMessage> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 rounded-xl bg-[color:var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? i18n.auth.creating : i18n.auth.createAccount}
        </button>
      </form>
    </AuthCard>
  );
}
