import Image from "next/image";
import Link from "next/link";
import { NavLinks } from "@/components/common/NavLinks";
import { NavMenu } from "@/components/common/NavMenu";
import { LanguageSwitch } from "@/components/common/LanguageSwitch";
import { getMessages } from "@/lib/i18n/server";

type TrackFlowNavProps = {
  subtitle?: string;
};

/**
 * Header for the public site: the board's blue band, carried on every page.
 *
 * The logo is server-rendered; the links (`NavLinks`) follow who is signed in: Sign in only
 * for visitors, an account menu once signed in, and Candidates and Backoffice for staff.
 * They read the session without ever redirecting, so the corporate page stays public.
 */
export async function TrackFlowNav({ subtitle }: TrackFlowNavProps) {
  const { nav } = await getMessages();
  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--board-deep)] bg-[color:var(--board)] text-white [--focus-ring:#ffffff]">
      <nav
        aria-label={nav.primary}
        className="mx-auto flex h-[var(--nav-h)] w-full max-w-[90rem] items-center justify-between gap-3 px-4 sm:px-8 md:px-10"
      >
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-[var(--radius-control)]">
          <Image
            src="/trackflow-logo.png"
            alt={nav.logo}
            width={40}
            height={40}
            className="h-9 w-9 shrink-0 rounded-[var(--radius-control)] bg-white object-cover sm:h-10 sm:w-10"
            priority
          />
          <span className="min-w-0">
            <span className="font-display block text-xl leading-none">TrackFlow</span>
            <span className="mt-1 hidden text-xs leading-none text-white min-[380px]:block">{subtitle ?? nav.subtitle}</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <NavLinks variant="bar" />
          </div>
          <LanguageSwitch />
          <NavMenu>
            <NavLinks variant="menu" />
          </NavMenu>
        </div>
      </nav>
    </header>
  );
}
