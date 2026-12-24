/** Tipos do contrato da API (/api/v1). */

export type Category = { id: number; name: string; slug: string; count?: number; sortOrder?: number; isActive?: boolean };

export type Service = {
  id: number;
  slug: string;
  name: string;
  categoryId: number;
  duration: number;
  buffer: number;
  price: number;
  priceFrom: boolean;
  short: string;
  description: string;
  includes: string[];
  care: string[];
  tone: string;
  featured: boolean;
  isRemoval: boolean;
  isAddon: boolean;
  bookableOnline: boolean;
  // somente painel
  deposit?: number | null;
  isPublic?: boolean;
  active?: boolean;
  sortOrder?: number;
};

export type Professional = { id: number; name: string; role: string; bio: string; color: string; photo: string | null; serviceIds: number[] };

export type StudioSettings = {
  studio_name: string;
  whatsapp: string;
  instagram: string;
  email: string;
  address_line: string;
  address_district: string;
  address_reference: string;
  address_city: string;
  deposit_default: number;
  late_tolerance_minutes: number;
  reschedule_min_hours: number;
  max_days_ahead: number;
  online_booking_open: boolean;
  policies_version: string;
};

export type Status = "aguardando" | "confirmado" | "concluido" | "faltou" | "cancelado" | "expirado";

export type Slot = { time: string; available: boolean };

export type PublicAppointment = {
  code: string;
  status: Status;
  statusLabel: string;
  date: string;
  start: string;
  end: string;
  startsAt: string;
  services: { name: string; duration: number; price: number }[];
  professional: { id: number; name: string; color: string };
  total: number;
  priceFrom: boolean;
  deposit: number;
  depositStatus: string | null;
  depositDueAt: string | null;
  needsRemoval: boolean;
  clientName?: string;
  pixKey?: string | null;
  whatsapp?: string | null;
  manageToken?: string;
  canChange?: boolean;
  canCancel?: boolean;
  rescheduleMinHours?: number;
  serviceIds?: number[];
};

export type PaymentRow = { id: number; kind: string; method: string; amount: number; fee: number; status: string; paidAt: string | null };

export type PanelAppointment = PublicAppointment & {
  id: number;
  client: { id: number; name: string; phone: string; email: string };
  clientNotes: string;
  internalNotes: string;
  source: "site" | "painel";
  rescheduleCount: number;
  payments: PaymentRow[];
  serviceIds: number[];
};

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type Me = { id: number; email: string; name: string; role: "admin" | "profissional" | "recepcao" | "desenvolvedor"; roleLabel: string; isOwner: boolean; isTeam: boolean; canEditContent: boolean; professionalId: number | null };

export type GalleryItem = { id: number; url: string; alt: string; caption: string; serviceId: number | null; featured: boolean; published: boolean; sortOrder: number; tags: string[] };
