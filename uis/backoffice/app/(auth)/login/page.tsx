import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import LoginPage from "@/components/auth/LoginPage";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getMessages();
  return { title: `${auth.signIn} | ${auth.productTitle}` };
}

export default function LoginRoutePage() {
  return <LoginPage />;
}
