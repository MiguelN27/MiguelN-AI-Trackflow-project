"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StateMessage } from "@/components/common/StateMessage";
import { InventoryPageShell, inventoryButtonClass } from "@/components/inventory/InventoryPageShell";
import { describeInventoryError, getOrders, INVENTORY_PATH } from "@/lib/inventory";
import type { InventoryOrder } from "@/types/inventory";

const dateOptions = {
  year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short",
} satisfies Intl.DateTimeFormatOptions;

export function OrdersPage() {
  const { locale, t: i18n, format } = useI18n();
  const [orders, setOrders] = useState<InventoryOrder[] | null>(null);
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const error = failure ? describeInventoryError(failure.cause, locale).message : null;

  useEffect(() => {
    let active = true;
    getOrders().then((items) => {
      if (active) setOrders(items);
    }).catch((failure: unknown) => {
      if (active) setFailure({ cause: failure });
    });
    return () => { active = false; };
  }, [attempt]);

  function retry() {
    setFailure(null);
    setOrders(null);
    setAttempt((current) => current + 1);
  }

  return (
    <InventoryPageShell title={i18n.modules.orderHistory}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600" role="status">{orders ? i18n.inventory.orderCount(orders.length, format.number(orders.length)) : error ? i18n.modules.ordersUnavailable : i18n.modules.loadingOrders}</p>
        <Link href={`${INVENTORY_PATH}/products`} className={inventoryButtonClass}>{i18n.modules.products}</Link>
      </div>
      {error ? <div role="alert"><StateMessage tone="error">{error}<div className="mt-3"><button className={inventoryButtonClass} onClick={retry}>{i18n.modules.retryAgain}</button></div></StateMessage></div> : null}
      {orders?.length === 0 ? <StateMessage tone="info">{i18n.modules.noOrders}</StateMessage> : null}
      {orders && orders.length > 0 ? (
        <div className="overflow-x-auto border-y border-[color:var(--border-soft)] bg-[color:var(--surface)]">
          <table className="block w-full text-left text-sm sm:table sm:min-w-[740px] sm:table-fixed">
            <caption className="sr-only">{i18n.modules.ordersNewest}</caption>
            <thead className="hidden border-b border-[color:var(--border-soft)] bg-slate-50 text-slate-600 sm:table-header-group">
              <tr>{[i18n.inventory.productName, i18n.modules.quantity, i18n.modules.orderType, i18n.inventory.creationDate, i18n.inventory.userUuid].map((label) => <th scope="col" key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr>
            </thead>
            <tbody className="block divide-y divide-slate-100 sm:table-row-group">
              {orders.map((order) => (
                <tr key={`${order.direction}-${order.id}`} className="grid grid-cols-2 gap-3 p-4 sm:table-row sm:p-0">
                  <th scope="row" className="col-span-2 min-w-0 break-words font-semibold sm:px-3 sm:py-4">{order.product_name}<span className="mt-1 block break-all font-mono text-xs font-normal text-slate-600">{order.product_sku}</span><span className="mt-1 block font-normal text-slate-600">{order.warehouse}</span></th>
                  <td className="min-w-0 tabular-nums sm:px-3 sm:py-4"><span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.quantity}</span>{format.number(order.quantity)}</td>
                  <td className="min-w-0 sm:px-3 sm:py-4"><span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.orderType}</span><span className={`inline-block rounded border px-2 py-1 text-xs font-semibold ${order.direction === "inbound" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-blue-200 bg-blue-50 text-blue-800"}`}>{order.direction === "inbound" ? i18n.modules.inbound : i18n.modules.outbound}</span></td>
                  <td className="col-span-2 min-w-0 sm:px-3 sm:py-4"><span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.createdAt}</span><time dateTime={order.created_at}>{format.dateTime(order.created_at, dateOptions)}</time></td>
                  <td className="col-span-2 min-w-0 break-all font-mono text-xs sm:px-3 sm:py-4"><span className="mb-1 block font-sans text-xs text-slate-600 sm:hidden">{i18n.modules.userId}</span>{order.user_uuid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </InventoryPageShell>
  );
}