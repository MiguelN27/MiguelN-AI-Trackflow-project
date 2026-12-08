import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { TrackyPage } from "@/components/tracky/TrackyPage";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: "Tracky | TrackFlow",
    description: locale === "es"
      ? "Habla con Tracky, el asistente de TrackFlow, sobre tus pedidos, devoluciones y entregas."
      : "Chat with Tracky, TrackFlow's support assistant, about your orders, returns and deliveries.",
  };
}

export default function TrackyRoutePage() {
  return <TrackyPage />;
}
