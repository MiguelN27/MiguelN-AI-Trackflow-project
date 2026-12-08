"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { StateMessage } from "@/components/common/StateMessage";
import { useFlowTelemetry } from "@/hooks/useFlowTelemetry";
import { GENERAL_ERROR_COPY, describeError } from "@/lib/friendly-error";
import {
  buildSupplierPayload,
  currencyForCountry,
  emptySupplierFormValues,
  formatCategoryLabel,
  formatStatusLabel,
  isSupplierCountry,
  isSupplierStatus,
  validateSupplierForm,
} from "@/lib/supplier";
import { createSupplier } from "@/services/suppliers-service";
import {
  SUPPLIER_CATEGORIES,
  SUPPLIER_COUNTRIES,
  SUPPLIER_STATUSES,
  type SupplierListItem,
  type SupplierCategory,
  type SupplierFormValues,
} from "@/types/supplier";
import { FormEvent, useState } from "react";

type SupplierCreateFormProps = {
  onCreated: (supplier: SupplierListItem) => void;
  onCancel: () => void;
};

const fieldClassName =
  "w-full rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--brand-primary)]";

/**
 * The form shows one message, so per-field problems from a 422 are listed with
 * a readable label (`rate_per_shipment` becomes "Rate per shipment") rather
 * than collapsed into a generic line that hides which input was wrong.
 */
function describeCreateError(error: unknown): string {
  const described = describeError(
    error,
    "Could not register the supplier. Check the form and try again.",
    GENERAL_ERROR_COPY,
  );
  const fieldMessages = Object.entries(described.fieldErrors).map(([field, message]) => {
    const label = field.replace(/_/g, " ").replace(/\./g, " ");
    return `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${message}`;
  });

  return fieldMessages.length > 0 ? fieldMessages.join(" ") : described.message;
}

export function SupplierCreateForm({ onCreated, onCancel }: SupplierCreateFormProps) {
  const { locale, t: i18n } = useI18n();
  const [values, setValues] = useState<SupplierFormValues>(emptySupplierFormValues());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const flow = useFlowTelemetry("supplier_creation", "suppliers_list");

  const derivedCurrency = currencyForCountry(values.country);

  function updateValues(patch: Partial<SupplierFormValues>): void {
    flow.fieldsEdited(patch);
    setError(null);
    setSuccess(null);
    setValues((currentValues) => ({ ...currentValues, ...patch }));
  }

  function toggleCategory(category: SupplierCategory): void {
    flow.fieldEdited("categories");
    setError(null);
    setSuccess(null);
    setValues((currentValues) => ({
      ...currentValues,
      categories: currentValues.categories.includes(category)
        ? currentValues.categories.filter((item) => item !== category)
        : [...currentValues.categories, category],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateSupplierForm(values);
    if (validationError) {
      flow.validationFailed("form", "other");
      flow.submitFailed();
      setError(validationError);
      setSuccess(null);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    flow.submitAttempted();

    try {
      const created = await createSupplier(buildSupplierPayload(values));
      flow.completed();
      setValues(emptySupplierFormValues());
      setSuccess(`${created.name} was added to the directory.`);
      onCreated(created);
    } catch (createError) {
      flow.submitFailed();
      setError(describeCreateError(createError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
      <label className="block text-sm text-slate-600 sm:col-span-2">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.name}</span>
        <input
          value={values.name}
          onChange={(event) => updateValues({ name: event.target.value })}
          placeholder={i18n.modules.supplierName}
          className={fieldClassName}
        />
      </label>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.country}</span>
        <select
          value={values.country}
          onChange={(event) => {
            const nextCountry = event.target.value;
            if (isSupplierCountry(nextCountry)) {
              updateValues({ country: nextCountry });
            }
          }}
          className={fieldClassName}
        >
          {SUPPLIER_COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {i18n.suppliers.countries[country]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.currency}</span>
        <input value={derivedCurrency} readOnly aria-readonly="true" className={`${fieldClassName} bg-slate-50 text-slate-500`} />
        <span className="mt-1 block text-xs text-slate-500">{i18n.modules.derivedCountry}</span>
      </label>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.shipmentRate}</span>
        <input
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          value={values.ratePerShipment}
          onChange={(event) => updateValues({ ratePerShipment: event.target.value })}
          placeholder="0.00"
          className={fieldClassName}
        />
      </label>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.status}</span>
        <select
          value={values.status}
          onChange={(event) => {
            const nextStatus = event.target.value;
            if (isSupplierStatus(nextStatus)) {
              updateValues({ status: nextStatus });
            }
          }}
          className={fieldClassName}
        >
          {SUPPLIER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatStatusLabel(status, locale)}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium text-[color:var(--foreground)]">{i18n.modules.categories}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SUPPLIER_CATEGORIES.map((category) => (
            <label key={category} className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={values.categories.includes(category)}
                onChange={() => toggleCategory(category)}
                className="h-4 w-4 rounded border-[color:var(--border-soft)] accent-[color:var(--brand-primary)]"
              />
              {formatCategoryLabel(category, locale)}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.serviceZone}</span>
        <input
          value={values.serviceZone}
          onChange={(event) => updateValues({ serviceZone: event.target.value })}
          placeholder={i18n.suppliers.regionHint}
          className={fieldClassName}
        />
      </label>

      <label className="block text-sm text-slate-600">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.contactEmail}</span>
        <input
          type="email"
          value={values.contactEmail}
          onChange={(event) => updateValues({ contactEmail: event.target.value })}
          placeholder={i18n.suppliers.emailHint}
          className={fieldClassName}
        />
      </label>

      <label className="block text-sm text-slate-600 sm:col-span-2">
        <span className="mb-1 block font-medium text-[color:var(--foreground)]">{i18n.modules.notes}</span>
        <textarea
          value={values.notes}
          onChange={(event) => updateValues({ notes: event.target.value })}
          rows={3}
          placeholder={i18n.suppliers.notesHint}
          className={fieldClassName}
        />
      </label>

      {error ? (
        <StateMessage tone="error" className="sm:col-span-2">
          {error}
        </StateMessage>
      ) : null}

      {success ? (
        <StateMessage tone="success" className="sm:col-span-2">
          {success}
        </StateMessage>
      ) : null}

      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[color:var(--border-soft)] px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-[color:var(--brand-primary)]/5"
        >
          {i18n.modules.close}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-[color:var(--brand-primary)] px-4 py-2 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? i18n.modules.creating : i18n.modules.createSupplier}
        </button>
      </div>
    </form>
  );
}
