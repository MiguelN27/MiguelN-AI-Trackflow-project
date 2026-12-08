import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import ResetPasswordPage from "@/components/auth/ResetPasswordPage";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getMessages();
  return { title: `${auth.resetTitle} | ${auth.productTitle}` };
}

export default function ResetPasswordRoutePage() {
  return <ResetPasswordPage />;
}
