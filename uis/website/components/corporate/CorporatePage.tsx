import Image from "next/image";
import Link from "next/link";
import { Journey } from "@/components/corporate/journey/Journey";
import { getMessages } from "@/lib/i18n/server";

const shell = "mx-auto w-full max-w-[90rem] px-5 sm:px-8 md:px-10";

/** The outcomes as a timetable: a status tile on each row's line, ruled like the board. */
async function BenefitsSection() {
  const { home } = await getMessages();
  return (
    <section id="benefits" className="scroll-mt-[var(--nav-h)]">
      <div className={`${shell} grid gap-10 py-16 md:grid-cols-12 md:py-24`}>
        <div className="md:col-span-5">
          <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] text-[color:var(--ink)]">
            {home.benefitsTitle}
          </h2>
          <p className="mt-5 max-w-[34rem] text-[1.0625rem] text-[color:var(--ink-muted)]">
            {home.benefitsIntro}
          </p>
        </div>
        <ul className="divide-y divide-[color:var(--hairline-strong)] border-y-2 border-[color:var(--ink)] md:col-span-7">
          {home.benefits.map((benefit) => (
            <li key={benefit.title} className="flex items-baseline gap-4 py-6 sm:gap-8">
              <span className="flap w-[6.75rem] shrink-0 text-[0.9375rem] sm:w-32">{benefit.tile}</span>
              <div className="min-w-0">
                <h3 className="font-display text-[1.625rem] text-[color:var(--ink)]">{benefit.title}</h3>
                <p className="mt-2 max-w-[40rem] text-[color:var(--ink-muted)]">{benefit.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The call to act, on the board's own blue: the company's rows, then the callback form. */
async function ContactSection() {
  const { home } = await getMessages();
  const companyFacts = [
    { term: home.founded, detail: "2009" },
    { term: home.headquarters, detail: home.monterrey, tiles: "MTY" },
    { term: home.techOffice, detail: home.zaragoza, tiles: "ZAZ" },
    { term: home.footprint, detail: home.footprintDetail },
  ];
  return (
    <section id="contact" className="scroll-mt-[var(--nav-h)] bg-[color:var(--board)] text-white [--focus-ring:#ffffff]">
      <div className={`${shell} grid gap-12 py-16 md:grid-cols-12 md:py-24`}>
        <div className="md:col-span-6">
          <h2 className="font-display text-[clamp(2rem,3.6vw,3.25rem)]">
            {home.contactTitle}
          </h2>
          <p className="mt-5 max-w-[34rem] text-[1.0625rem]">
            {home.contactIntro}
          </p>

          <dl className="mt-8 divide-y divide-white/25 border-y border-white/50">
            {companyFacts.map((fact) => (
              <div
                key={fact.term}
                className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-x-4 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]"
              >
                <dt className="text-sm">{fact.term}</dt>
                <dd className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-semibold">
                  {fact.tiles ? (
                    <span className="flap px-1.5 text-sm" aria-hidden="true">
                      {fact.tiles}
                    </span>
                  ) : null}
                  {fact.detail}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <h3 className="font-display text-[1.625rem]">{home.reachUs}</h3>
            <p className="mt-2 max-w-[34rem]">
              {home.reachUsDetail}
            </p>
            <dl className="mt-4 grid gap-1.5">
              <div className="flex flex-wrap gap-x-2">
                <dt>{home.phone}:</dt>
                <dd className="tabular font-semibold">+52 81 5555 0146</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt>{home.email}:</dt>
                <dd className="font-semibold">hello@trackflowlogistics.com</dd>
              </div>
            </dl>
          </div>
        </div>

        <form
          className="panel self-start p-6 text-[color:var(--ink)] [--focus-ring:var(--brand-primary)] sm:p-8 md:col-span-6 lg:col-span-5 lg:col-start-8"
          action="#"
          method="post"
          aria-label={home.callbackForm}
        >
          <h3 className="font-display text-[1.75rem] text-[color:var(--ink)]">{home.shareDetails}</h3>

          <div className="mt-6 grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-[color:var(--ink)]" htmlFor="lead-name">
              {home.name}
              <input
                id="lead-name"
                name="name"
                type="text"
                required
                className="field w-full font-normal"
                placeholder={home.fullName}
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold text-[color:var(--ink)]" htmlFor="lead-email">
              {home.email}
              <input
                id="lead-email"
                name="email"
                type="email"
                required
                className="field w-full font-normal"
                placeholder={home.emailExample}
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold text-[color:var(--ink)]" htmlFor="lead-phone">
              {home.phoneNumber}
              <input
                id="lead-phone"
                name="phone"
                type="tel"
                required
                className="field w-full font-normal"
                placeholder="+52 81 5555 0146"
              />
            </label>
          </div>

          <button type="submit" className="btn-accent mt-6 min-h-12 w-full text-[0.9375rem] sm:w-auto sm:px-6">
            {home.callbackSubmit}
          </button>
        </form>
      </div>
    </section>
  );
}

async function CorporateFooter() {
  const { home, nav } = await getMessages();
  return (
    <footer className="bg-[color:var(--board-deep)] text-white [--focus-ring:#ffffff]">
      <div className={`${shell} grid gap-10 py-14 md:grid-cols-12`}>
        <div className="md:col-span-5">
          <div className="flex items-center gap-3">
            <Image
              src="/trackflow-logo.png"
              alt={home.footerLogo}
              width={40}
              height={40}
              className="h-10 w-10 rounded-[var(--radius-control)] bg-white object-cover"
            />
            <p className="font-display text-xl">TrackFlow Inc.</p>
          </div>
          <p className="mt-4 max-w-[30rem] text-sm text-[#dce6fb]">
            {home.footerDescription}
          </p>
        </div>
        <div className="md:col-span-3">
          <p className="font-semibold">{home.quickLinks}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="#services" className="text-[#dce6fb] underline-offset-4 hover:text-white hover:underline">
                {home.services}
              </Link>
            </li>
            <li>
              <Link href="#benefits" className="text-[#dce6fb] underline-offset-4 hover:text-white hover:underline">
                {home.outcomes}
              </Link>
            </li>
            <li>
              <Link href="#contact" className="text-[#dce6fb] underline-offset-4 hover:text-white hover:underline">
                {nav.contact}
              </Link>
            </li>
          </ul>
        </div>
        <div className="md:col-span-4">
          <p className="font-semibold">{home.motto}</p>
          <p className="font-display mt-3 text-[1.75rem]">&quot;{nav.subtitle}&quot;</p>
        </div>
      </div>
      <div className="border-t border-white/15 py-4 text-center text-xs text-[#dce6fb]">
        {home.copyright}
      </div>
    </footer>
  );
}

export function CorporatePage() {
  return (
    <main>
      <Journey />
      <BenefitsSection />
      <ContactSection />
      <CorporateFooter />
    </main>
  );
}
