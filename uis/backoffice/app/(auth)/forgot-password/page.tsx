import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import ForgotPasswordPage from "@/components/auth/ForgotPasswordPage";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getMessages();
  return { title: `${auth.forgotTitleTag} | ${auth.productTitle}` };
}

export default function ForgotPasswordRoutePage() {
  return <ForgotPasswordPage />;
}
