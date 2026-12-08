"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { type FormEvent, useState } from "react";
import { StateMessage } from "@/components/common/StateMessage";
import { inventoryButtonClass } from "@/components/inventory/InventoryPageShell";
import { createProduct, describeInventoryError } from "@/lib/inventory";
import type { Messages } from "@/lib/i18n/messages";
import type { Product, Warehouse } from "@/types/inventory";

const WAREHOUSE_OPTIONS: readonly Warehouse[] = ["Monterrey", "Zaragoza"];
// Kept in step with ProductName / ProductSKU in services/inventory/schemas.py.
const NAME_MAX = 200;
const SKU_MAX = 100;

type Fields = { name: string; sku: string; warehouse: Warehouse | "" };
type FieldErrors = Partial<Record<keyof Fields, string>>;

function validate(fields: Fields, copy: Messages["inventory"]): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.name.trim()) errors.name = copy.enterName;
  else if (fields.name.trim().length > NAME_MAX) errors.name = copy.maxLength(NAME_MAX);
  if (!fields.sku.trim()) errors.sku = copy.enterSku;
  else if (fields.sku.trim().length > SKU_MAX) errors.sku = copy.maxLength(SKU_MAX);
  if (!fields.warehouse) errors.warehouse = copy.chooseWarehouse;
  return errors;
}

const inputClass =
  "mt-1 block w-full rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 text-sm font-normal outline-none transition focus:border-[color:var(--brand-primary)]";

/**
 * Registers a product in one warehouse (`POST /inventory/products`). A product starts with
 * no stock: stock only ever comes from an inbound order, so the form asks for nothing else.
 * The same SKU may exist once per warehouse; the API refuses a duplicate in the same one.
 */
export function NewProductForm({ onCreated }: { onCreated: (product: Product) => void }) {
  const { locale, t: i18n } = useI18n();
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<Fields>({ name: "", sku: "", warehouse: "" });
  const [showValidation, setShowValidation] = useState(false);
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  const [created, setCreated] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const serverErrors = failure ? describeInventoryError(failure.cause, locale) : null;
  const errors = showValidation ? validate(fields, i18n.inventory) : (serverErrors?.fieldErrors ?? {});

  function update(patch: Partial<Fields>) {
    setFields((current) => ({ ...current, ...patch }));
    setShowValidation(false);
    setFailure(null);
    setCreated(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(fields, i18n.inventory);
    if (Object.keys(found).length > 0) {
      setShowValidation(true);
      return;
    }
    setSaving(true);
    try {
      const product = await createProduct({
        name: fields.name.trim(),
        sku: fields.sku.trim(),
        warehouse: fields.warehouse as Warehouse,
      });
      onCreated(product);
      setCreated(product);
      setShowValidation(false);
      setFailure(null);
      setFields({ name: "", sku: "", warehouse: "" });
    } catch (error) {
      setFailure({ cause: error });
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className={inventoryButtonClass} onClick={() => setOpen(true)}>
        {i18n.modules.newProduct}
      </button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="new-product-title"
      className="mb-5 w-full rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5"
    >
      <h2 id="new-product-title" className="text-base font-semibold text-[color:var(--foreground)]">
        {i18n.modules.newProduct}
      </h2>
      <p className="mt-1 text-sm text-slate-600">{i18n.modules.inboundHint}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          {i18n.modules.name}
          <input
            className={inputClass}
            value={fields.name}
            maxLength={NAME_MAX}
            onChange={(event) => update({ name: event.target.value })}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "new-product-name-error" : undefined}
          />
          {errors.name ? (
            <span id="new-product-name-error" className="mt-1 block text-xs font-normal text-red-700">
              {errors.name}
            </span>
          ) : null}
        </label>
        <label className="text-sm font-semibold">
          SKU
          <input
            className={`${inputClass} font-mono`}
            value={fields.sku}
            maxLength={SKU_MAX}
            onChange={(event) => update({ sku: event.target.value })}
            aria-invalid={errors.sku ? true : undefined}
            aria-describedby={errors.sku ? "new-product-sku-error" : undefined}
          />
          {errors.sku ? (
            <span id="new-product-sku-error" className="mt-1 block text-xs font-normal text-red-700">
              {errors.sku}
            </span>
          ) : null}
        </label>
        <label className="text-sm font-semibold">
          {i18n.modules.warehouse}
          <select
            className={inputClass}
            value={fields.warehouse}
            onChange={(event) => update({ warehouse: event.target.value as Warehouse | "" })}
            aria-invalid={errors.warehouse ? true : undefined}
            aria-describedby={errors.warehouse ? "new-product-warehouse-error" : undefined}
          >
            <option value="">{i18n.modules.choose}</option>
            {WAREHOUSE_OPTIONS.map((warehouse) => (
              <option key={warehouse} value={warehouse}>
                {warehouse}
              </option>
            ))}
          </select>
          {errors.warehouse ? (
            <span id="new-product-warehouse-error" className="mt-1 block text-xs font-normal text-red-700">
              {errors.warehouse}
            </span>
          ) : null}
        </label>
      </div>
      {serverErrors ? (
        <div role="alert" className="mt-4">
          <StateMessage tone="error">{serverErrors.message}</StateMessage>
        </div>
      ) : null}
      {created ? (
        <div role="status" className="mt-4">
          <StateMessage tone="success">{i18n.inventory.productCreated(created.name, created.sku, created.warehouse)}</StateMessage>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--brand-primary)] px-5 py-2 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:opacity-60"
        >
          {saving ? i18n.modules.adding : i18n.modules.addProduct}
        </button>
        <button type="button" className={inventoryButtonClass} onClick={() => setOpen(false)}>
          {i18n.modules.close}
        </button>
      </div>
    </form>
  );
}
