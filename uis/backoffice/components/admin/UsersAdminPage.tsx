"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import { localizeApiMessage } from "@/lib/i18n/api-messages";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/auth/AuthProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StateMessage } from "@/components/common/StateMessage";
import {
  describeUsersError,
  listUsers,
  type ManagedUser,
  ROLE_OPTIONS,
  sortUsers,
  updateUserAccess,
} from "@/lib/users-admin";
import type { UserRole } from "@/types/auth";

/**
 * Every account, its role and whether it may sign in. Administrators only (the menu shows
 * it to them alone, `StaffGate` refuses anyone else, and the API refuses role changes from
 * anyone else).
 *
 * Your own row is read-only here: demoting or deactivating yourself could leave TrackFlow
 * without an administrator. Ask another administrator, or use `uv run seed-user`.
 */
export function UsersAdminPage() {
  const { locale, t: i18n, format } = useI18n();
  const { user } = useSession();
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState<string | null>(null);
  const [rowMessage, setRowMessage] = useState<({ tone: "success" } | { tone: "error"; text: string }) & { id: string } | null>(null);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listUsers()
      .then((data) => {
        if (active) setUsers(sortUsers(data));
      })
      .catch((failure: unknown) => {
        if (active) setError(describeUsersError(failure));
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  async function change(target: ManagedUser, changes: { role?: UserRole; is_active?: boolean }) {
    setSaving(target.id);
    setRowMessage(null);
    try {
      const updated = await updateUserAccess(target.id, changes);
      setUsers((current) => (current ? current.map((row) => (row.id === updated.id ? updated : row)) : current));
      setRowMessage({ id: target.id, tone: "success" });
    } catch (failure) {
      setRowMessage({ id: target.id, tone: "error", text: describeUsersError(failure) });
    } finally {
      setSaving(null);
    }
  }

  const counts = users
    ? ROLE_OPTIONS.map((option) => ({ ...option, count: users.filter((row) => row.role === option.role).length }))
    : [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <PageHeader section={i18n.navigation.sections.admin[0]} title={i18n.modules.usersRoles}>
        {i18n.modules.adminIntro}
      </PageHeader>

      {error ? (
        <StateMessage tone="error">
          <p>{localizeApiMessage(error, locale)}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-red-300 bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            {i18n.modules.retryAgain}
          </button>
        </StateMessage>
      ) : null}
      {!users && !error ? <StateMessage tone="info">{i18n.modules.loadingAccounts}</StateMessage> : null}

      {users ? (
        <>
          <ul className="mb-4 flex flex-wrap gap-2 text-sm">
            {counts.map((option) => (
              <li key={option.role} className="rounded-full border border-[color:var(--border-soft)] px-3 py-1 text-slate-700">
                {i18n.modules.adminRoleNames[option.role]}: <strong>{format.number(option.count)}</strong>
              </li>
            ))}
          </ul>
          <div className="overflow-x-auto rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)]">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">{i18n.modules.adminCaption}</caption>
              <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  {i18n.modules.adminColumns.map((label) => (
                    <th key={label} scope="col" className="px-4 py-3 font-semibold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((row) => {
                  const self = user?.email.toLowerCase() === row.email.toLowerCase();
                  const busy = saving === row.id;
                  return (
                    <tr key={row.id} className="border-b border-[color:var(--border-soft)]/60 align-top">
                      <th scope="row" className="px-4 py-3 font-medium">
                        <span className="font-mono text-xs">{row.email}</span>
                        {self ? <span className="ml-2 text-xs font-normal text-slate-500">{i18n.modules.adminYou}</span> : null}
                        {rowMessage?.id === row.id ? (
                          <span
                            role={rowMessage.tone === "error" ? "alert" : "status"}
                            className={`mt-1 block text-xs font-normal ${rowMessage.tone === "error" ? "text-red-700" : "text-slate-600"}`}
                          >
                            {rowMessage.tone === "success" ? i18n.modules.adminSaved : localizeApiMessage(rowMessage.text, locale)}
                          </span>
                        ) : null}
                      </th>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`role-${row.id}`}>
                          {i18n.modules.adminRoleFor(row.email)}
                        </label>
                        <select
                          id={`role-${row.id}`}
                          value={row.role}
                          disabled={self || busy}
                          onChange={(event) => void change(row, { role: event.target.value as UserRole })}
                          className="rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-1.5 text-sm disabled:opacity-60"
                        >
                          {ROLE_OPTIONS.map((option) => (
                            <option key={option.role} value={option.role}>
                              {i18n.auth.roles[option.role]}
                            </option>
                          ))}
                        </select>
                        <span className="mt-1 block text-xs text-slate-500">
                          {i18n.modules.adminRoleHelp[row.role]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`block text-sm ${row.is_active ? "text-[color:var(--foreground)]" : "text-slate-500"}`}>
                          {row.is_active ? i18n.modules.active : i18n.modules.deactivated}
                        </span>
                        {self ? null : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void change(row, { is_active: !row.is_active })}
                            className="mt-1 text-xs font-semibold text-[color:var(--brand-primary)] hover:underline disabled:opacity-60"
                          >
                            {row.is_active ? i18n.modules.deactivate : i18n.modules.reactivate}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {Number.isNaN(Date.parse(row.created_at)) ? row.created_at : format.date(row.created_at, { dateStyle: "medium" }, "en-GB")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {i18n.modules.adminSelf}
          </p>
        </>
      ) : null}
    </main>
  );
}
