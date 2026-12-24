import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/primitives";
import { getCatalog, getProfessionals, getSettings } from "@/lib/server-api";
import { BookingFlow } from "./flow";

export const metadata: Metadata = { title: "Agendar horário" };

export default async function BookingPage() {
  const [{ services, categories }, professionals, settings] = await Promise.all([getCatalog(), getProfessionals(), getSettings()]);
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1240px] space-y-4 px-6 py-10 md:px-10">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-12 w-96 max-w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <BookingFlow services={services} categories={categories} professionals={professionals} deposit={settings.deposit_default} bookingOpen={settings.online_booking_open} />
    </Suspense>
  );
}
