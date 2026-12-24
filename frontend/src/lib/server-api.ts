/**
 * Leitura de dados públicos no servidor (Server Components), com cache curto.
 * Se a API estiver fora do ar, devolve um estado vazio e a página mostra um aviso
 * em vez de quebrar.
 */
import { cacheLife } from "next/cache";
import { instagramUrl, PAYMENT_POLICY } from "./format";
import type { Category, GalleryItem, Professional, Service, StudioSettings } from "./types";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BACKEND}/api/v1/public${path}`, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const DEFAULT_SETTINGS: StudioSettings = {
  studio_name: "Olívia Nails Design",
  whatsapp: "",
  instagram: "@olivia_nailsdesign",
  email: "",
  address_line: "Rua 01, esquina com a Rua 13, nº 55",
  address_district: "Setor Jardim América",
  address_reference: "Em frente ao Campo da Trimil, próximo ao Colégio Integral Rita Andrade",
  address_city: "",
  deposit_default: 30,
  late_tolerance_minutes: 15,
  reschedule_min_hours: 24,
  max_days_ahead: 60,
  online_booking_open: true,
  policies_version: "",
};

export async function getSettings(): Promise<StudioSettings> {
  "use cache";
  cacheLife("minutes");
  return (await get<StudioSettings>("/settings")) ?? DEFAULT_SETTINGS;
}

export type Catalog = { categories: Category[]; services: Service[]; offline: boolean };

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("minutes");
  const data = await get<{ categories: Category[]; services: Service[] }>("/catalog");
  return data ? { ...data, offline: false } : { categories: [], services: [], offline: true };
}

export async function getService(slug: string): Promise<Service | null> {
  "use cache";
  cacheLife("minutes");
  return get<Service>(`/services/${encodeURIComponent(slug)}`);
}

export async function getProfessionals(): Promise<Professional[]> {
  "use cache";
  cacheLife("minutes");
  return (await get<Professional[]>("/professionals")) ?? [];
}

export async function getGallery(featured = false): Promise<GalleryItem[]> {
  "use cache";
  cacheLife("minutes");
  return (await get<GalleryItem[]>(`/gallery${featured ? "?featured=1" : ""}`)) ?? [];
}

export type Policies = {
  deposit: string;
  lateTolerance: number;
  rescheduleHours: number;
  payments: string[];
  address: { line: string; district: string; reference: string; city: string };
  instagram: string;
  instagramHandle: string;
  whatsapp: string;
  bookingOpen: boolean;
};

/** Regras e contato no formato usado pelas páginas (vêm das configurações do painel). */
export async function getPolicies(): Promise<Policies> {
  const s = await getSettings();
  return {
    deposit: s.deposit_default.toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
    lateTolerance: s.late_tolerance_minutes,
    rescheduleHours: s.reschedule_min_hours,
    payments: PAYMENT_POLICY,
    address: { line: s.address_line, district: s.address_district, reference: s.address_reference, city: s.address_city },
    instagram: instagramUrl(s.instagram),
    instagramHandle: s.instagram,
    whatsapp: s.whatsapp,
    bookingOpen: s.online_booking_open,
  };
}
