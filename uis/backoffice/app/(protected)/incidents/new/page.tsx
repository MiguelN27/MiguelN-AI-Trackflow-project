import { IncidentForm } from "@/components/incidents/IncidentForm";
import { getMessages } from "@/lib/i18n/server";
import Link from "next/link";

export default async function NewIncidentRoutePage() {
  const { incidents, modules } = await getMessages();
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 md:px-10">
      <div className="space-y-6">
        <section className="rounded-3xl border border-[color:var(--border-soft)] bg-[color:var(--surface)]/90 p-6 shadow-[0_24px_90px_rgba(37,99,235,0.12)] backdrop-blur md:p-8">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[color:var(--brand-primary)]">
            {modules.incidentManager}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-[color:var(--foreground)] md:text-4xl">
            {incidents.reportTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-600 md:text-base">
            {incidents.reportIntro}
          </p>
          <p className="mt-4 text-sm">
            <Link
              href="/incidents"
              className="font-semibold text-[color:var(--brand-primary)] underline-offset-4 hover:underline"
            >
              {incidents.seeIncidents}
            </Link>
          </p>
        </section>

        <section className="rounded-3xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-6 shadow-[0_16px_38px_-28px_rgba(37,99,235,0.35)] md:p-8">
          <h2 className="text-2xl font-semibold text-[color:var(--foreground)]">{incidents.formHeading}</h2>
          <p className="mt-1 mb-6 text-sm text-slate-600">
            {incidents.required("*")}
          </p>
          <IncidentForm />
        </section>
      </div>
    </main>
  );
}
