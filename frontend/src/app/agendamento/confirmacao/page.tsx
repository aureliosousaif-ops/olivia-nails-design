import type { Metadata } from "next";
import { Suspense } from "react";
import BookingLayout from "@/app/agendar/layout";
import { Skeleton } from "@/components/ui/primitives";
import { getPolicies } from "@/lib/server-api";
import { Confirmation } from "./view";

export const metadata: Metadata = { title: "Solicitação recebida", robots: { index: false } };

export default async function ConfirmationPage() {
  const policies = await getPolicies();
  return (
    <BookingLayout>
      <Suspense fallback={<div className="mx-auto max-w-2xl px-6 py-16"><Skeleton className="h-96 w-full" /></div>}>
        <Confirmation policies={policies} />
      </Suspense>
    </BookingLayout>
  );
}
