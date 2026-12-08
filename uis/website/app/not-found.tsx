import { getMessages } from "@/lib/i18n/server";
import Link from "next/link";
import { FlapText } from "@/components/common/FlapText";
import { StateMessage } from "@/components/common/StateMessage";

/** Any address that matches no page. */
export default async function NotFound() {
  const { common } = await getMessages();
  const { errors } = common;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-20">
      {/* The board shows the status code; the message below says it in words. */}
      <div className="text-[3.25rem]" aria-hidden="true">
        <FlapText text="404" />
      </div>
      <StateMessage tone="info" className="mt-6">
        <p className="font-semibold">{errors.notFound}</p>
        <p className="mt-1">{errors.missingLink}</p>
        <Link
          href="/"
          className="text-link mt-4 inline-flex text-sm"
        >
          {errors.goHome}
        </Link>
      </StateMessage>
    </main>
  );
}
