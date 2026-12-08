import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import RegisterPage from "@/components/auth/RegisterPage";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getMessages();
  return { title: `${auth.createAccount} | ${auth.productTitle}` };
}

export default function RegisterRoutePage() {
  return <RegisterPage />;
}
