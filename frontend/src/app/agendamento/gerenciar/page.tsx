import type { Metadata } from "next";
import BookingLayout from "@/app/agendar/layout";
import { getPolicies } from "@/lib/server-api";
import { ManageView } from "./view";

export const metadata: Metadata = { title: "Meu agendamento", robots: { index: false } };

export default async function ManagePage() {
  const policies = await getPolicies();
  return (
    <BookingLayout>
      <div className="mx-auto max-w-3xl px-6 pt-12 pb-24">
        <ManageView policies={policies} />
      </div>
    </BookingLayout>
  );
}
