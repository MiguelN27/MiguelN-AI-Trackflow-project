"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StateMessage } from "@/components/common/StateMessage";
import { InventoryPageShell, inventoryButtonClass } from "@/components/inventory/InventoryPageShell";
import { NewProductForm } from "@/components/inventory/NewProductForm";
import { describeInventoryError, getProducts, INVENTORY_PATH, stockLevel } from "@/lib/inventory";
import type { Product } from "@/types/inventory";

const stockClasses = {
  out: "bg-red-50 text-red-800 border-red-200",
  low: "bg-amber-50 text-amber-900 border-amber-300",
  healthy: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export function ProductsPage() {
  const { locale, t: i18n, format } = useI18n();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const error = failure ? describeInventoryError(failure.cause, locale).message : null;

  useEffect(() => {
    let active = true;
    getProducts().then((items) => {
      if (active) setProducts(items);
    }).catch((failure: unknown) => {
      if (active) setFailure({ cause: failure });
    });
    return () => { active = false; };
  }, [attempt]);

  function retry() {
    setFailure(null);
    setProducts(null);
    setAttempt((current) => current + 1);
  }

  return (
    <InventoryPageShell title={i18n.modules.products}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600" role="status">
          {products ? i18n.inventory.productCount(products.length, format.number(products.length)) : error ? i18n.modules.productsUnavailable : i18n.modules.loadingProducts}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link className={inventoryButtonClass} href={`${INVENTORY_PATH}/orders`}>{i18n.modules.orderHistory}</Link>
        </div>
      </div>
      <div className="mb-5">
        <NewProductForm onCreated={(product) => setProducts((current) => [product, ...(current ?? [])])} />
      </div>
      {error ? <div role="alert"><StateMessage tone="error">{error}<div className="mt-3"><button className={inventoryButtonClass} onClick={retry}>{i18n.modules.retryAgain}</button></div></StateMessage></div> : null}
      {products?.length === 0 ? <StateMessage tone="info">{i18n.modules.noProducts}</StateMessage> : null}
      {products && products.length > 0 ? (
        <div className="overflow-x-auto border-y border-[color:var(--border-soft)] bg-[color:var(--surface)]">
          <table className="block w-full text-left text-sm sm:table sm:min-w-[640px] sm:table-fixed">
            <caption className="sr-only">{i18n.modules.productsStock}</caption>
            <thead className="hidden border-b border-[color:var(--border-soft)] bg-slate-50 text-slate-600 sm:table-header-group">
              <tr>{[i18n.modules.name, "SKU", i18n.modules.warehouse, i18n.modules.currentStock, i18n.navigation.links["/backoffice/inventory/orders"][0]].map((label) => <th scope="col" key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr>
            </thead>
            <tbody className="block divide-y divide-slate-100 sm:table-row-group">
              {products.map((product) => {
                const level = stockLevel(product.current_stock);
                return (
                  <tr key={product.id} className="grid grid-cols-2 gap-3 p-4 sm:table-row sm:p-0">
                    <th scope="row" className="col-span-2 min-w-0 break-words font-semibold sm:px-3 sm:py-4">{product.name}</th>
                    <td className="min-w-0 break-all font-mono text-xs sm:px-3 sm:py-4"><span className="mb-1 block font-sans text-xs text-slate-600 sm:hidden">SKU</span>{product.sku}</td>
                    <td className="min-w-0 sm:px-3 sm:py-4"><span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.warehouse}</span>{product.warehouse}</td>
                    <td className="col-span-2 min-w-0 sm:px-3 sm:py-4"><span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.currentStock}</span><span className="block font-semibold tabular-nums">{format.number(product.current_stock)}</span><span className={`mt-1 inline-block rounded border px-2 py-1 text-xs font-medium ${stockClasses[level]}`}>{i18n.modules.stockLevel[level]}</span></td>
                    <td className="col-span-2 min-w-0 sm:px-3 sm:py-4"><div className="flex flex-wrap items-start gap-x-5 gap-y-2 sm:flex-col">
                      <Link className="min-h-11 content-center text-blue-700 underline underline-offset-4" href={`${INVENTORY_PATH}/orders/inbound?product_id=${encodeURIComponent(product.id)}`} aria-label={i18n.modules.orderFor(i18n.modules.inboundOrder, product.name, product.warehouse)}>{i18n.modules.inboundOrder}</Link>
                      <Link className="min-h-11 content-center text-blue-700 underline underline-offset-4" href={`${INVENTORY_PATH}/orders/outbound?product_id=${encodeURIComponent(product.id)}`} aria-label={i18n.modules.orderFor(i18n.modules.outboundOrder, product.name, product.warehouse)}>{i18n.modules.outboundOrder}</Link>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </InventoryPageShell>
  );
}