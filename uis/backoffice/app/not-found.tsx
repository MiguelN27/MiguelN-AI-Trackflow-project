import { getMessages } from "@/lib/i18n/server";
import Link from "next/link";
import { StateMessage } from "@/components/common/StateMessage";

/** Any address that matches no page. */
export default async function NotFound() {
  const { common } = await getMessages();
  const { errors } = common;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
      <StateMessage tone="info">
        <p className="font-semibold">{errors.notFound}</p>
        <p className="mt-1">{errors.missingLink}</p>
        <Link
          href="/"
          className="mt-4 inline-flex text-sm font-semibold text-[color:var(--brand-primary)] hover:underline"
        >
          {errors.goHome}
        </Link>
      </StateMessage>
    </main>
  );
}
