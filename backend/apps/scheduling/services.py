"""Regras de negócio do agendamento. Toda escrita passa por aqui (views só orquestram)."""

from __future__ import annotations

import hashlib
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.catalog.models import Service
from apps.clients.models import Client, normalize_phone
from apps.core import business
from apps.core.exceptions import BusinessError
from apps.finance.models import Payment

from . import availability
from .models import Appointment, AppointmentEvent, AppointmentService, Professional

CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # sem 0/O, 1/I/L


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def _new_code() -> str:
    for _ in range(20):
        code = "OLV-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(4))
        if not Appointment.objects.filter(code=code).exists():
            return code
    raise RuntimeError("Não foi possível gerar código único")


def _log(appt: Appointment, type_: str, actor=None, **data):
    AppointmentEvent.objects.create(appointment=appt, actor=actor if getattr(actor, "is_authenticated", False) else None, type=type_, data=data)


@dataclass
class Plan:
    services: list[Service]
    duration: int
    buffer: int
    total: Decimal
    price_is_from: bool
    deposit: Decimal


def build_plan(service_ids: list[int], needs_removal: bool = False, *, online: bool = True) -> Plan:
    if not service_ids:
        raise BusinessError("Escolha pelo menos um serviço.", "no_service", 400)
    qs = Service.objects.filter(pk__in=service_ids, is_active=True)
    if online:
        qs = qs.filter(bookable_online=True, is_public=True)
    services = list(qs)
    if len(services) != len(set(service_ids)):
        raise BusinessError("Algum serviço escolhido não está disponível.", "invalid_service", 400)
    if online and all(s.is_addon for s in services):
        raise BusinessError("Adicionais precisam de um serviço principal.", "addon_only", 400)
    if needs_removal and not any(s.is_removal for s in services):
        removal = Service.objects.filter(is_removal=True, is_active=True).first()
        if removal:
            services.append(removal)
    deposit_default = business.get_decimal("deposit_default")
    overrides = [s.deposit_amount for s in services if s.deposit_amount is not None]
    return Plan(
        services=services,
        duration=sum(s.duration_minutes for s in services),
        buffer=max((s.buffer_after_minutes for s in services), default=0),
        total=sum((s.price for s in services), Decimal("0")),
        price_is_from=any(s.price_is_from for s in services),
        deposit=max(overrides) if overrides else deposit_default,
    )


def pick_professional(plan: Plan, professional_id: int | None) -> Professional:
    qs = Professional.objects.filter(is_active=True, accepts_online=True)
    if professional_id:
        prof = qs.filter(pk=professional_id).first()
        if not prof:
            raise BusinessError("Profissional indisponível.", "invalid_professional", 400)
        return prof
    # "Sem preferência": quem realiza todos os serviços (ou a única profissional).
    ids = [s.id for s in plan.services]
    candidates = [p for p in qs.prefetch_related("services") if set(ids) <= {s.id for s in p.services.all()} or not p.services.exists()]
    if not candidates:
        raise BusinessError("Nenhuma profissional realiza essa combinação de serviços.", "no_professional", 400)
    return candidates[0]


def expire_overdue(now: datetime | None = None) -> int:
    """Libera pedidos cujo prazo do sinal venceu. Chamado no início de cada escrita e por comando agendado."""
    now = now or timezone.now()
    overdue = list(Appointment.objects.filter(status=Appointment.Status.AWAITING_DEPOSIT, deposit_due_at__lt=now))
    for appt in overdue:
        appt.status = Appointment.Status.EXPIRED
        appt.save(update_fields=["status", "updated_at"])
        appt.payments.filter(kind=Payment.Kind.DEPOSIT, status=Payment.Status.PENDING).delete()
        _log(appt, "expirado")
    return len(overdue)


@transaction.atomic
def create_appointment(
    *,
    name: str,
    phone: str,
    email: str = "",
    service_ids: list[int],
    starts_at: datetime,
    professional_id: int | None = None,
    needs_removal: bool = False,
    notes: str = "",
    accepted_policies: bool = False,
    source: str = Appointment.Source.SITE,
    confirmed: bool = False,
    actor=None,
    now: datetime | None = None,
) -> tuple[Appointment, str]:
    now = now or timezone.now()
    online = source == Appointment.Source.SITE
    if online and not business.get("online_booking_open"):
        raise BusinessError("A agenda online está fechada no momento.", "booking_closed", 403)
    if online and not accepted_policies:
        raise BusinessError("É preciso aceitar as políticas de atendimento.", "policies", 400)
    try:
        phone_e164 = normalize_phone(phone)
    except ValueError as e:
        raise BusinessError(str(e), "invalid_phone", 400) from e

    plan = build_plan(service_ids, needs_removal, online=online)
    prof = pick_professional(plan, professional_id) if online else Professional.objects.get(pk=professional_id) if professional_id else pick_professional(plan, None)

    # Serializa escritas da mesma profissional (PostgreSQL: lock de linha; SQLite: transação IMMEDIATE).
    Professional.objects.select_for_update().filter(pk=prof.pk).first()
    expire_overdue(now)

    if online:
        earliest, last_day = availability.booking_window(now)
        if starts_at < earliest or timezone.localtime(starts_at).date() > last_day:
            raise BusinessError("Este horário não está mais disponível para agendamento online.", "outside_window")
    if not availability.is_slot_free(prof, starts_at, plan.duration, plan.buffer, now=now):
        raise BusinessError("Este horário acabou de ser reservado. Escolha outro.", "slot_taken")

    client, created = Client.objects.get_or_create(phone=phone_e164, defaults={"name": name.strip(), "email": email})
    if not created:
        changed = []
        if name.strip() and client.name != name.strip():
            client.name = name.strip()
            changed.append("name")
        if email and client.email != email:
            client.email = email
            changed.append("email")
        if changed:
            client.save(update_fields=changed + ["updated_at"])
    if accepted_policies and not client.consent_at:
        client.consent_at = now
        client.save(update_fields=["consent_at", "updated_at"])

    raw_token = secrets.token_urlsafe(24)
    ends_at = starts_at + timedelta(minutes=plan.duration)
    appt = Appointment.objects.create(
        code=_new_code(),
        client=client,
        professional=prof,
        starts_at=starts_at,
        ends_at=ends_at,
        blocked_until=ends_at + timedelta(minutes=plan.buffer),
        status=Appointment.Status.CONFIRMED if confirmed else Appointment.Status.AWAITING_DEPOSIT,
        source=source,
        needs_removal=needs_removal or any(s.is_removal for s in plan.services),
        client_notes=notes,
        total_price=plan.total,
        price_is_from=plan.price_is_from,
        deposit_amount=plan.deposit,
        deposit_due_at=None if confirmed else now + timedelta(minutes=business.get_int("deposit_window_minutes")),
        manage_token_hash=hash_token(raw_token),
        policies_accepted_at=now if accepted_policies else None,
        policies_version=str(business.get("policies_version")) if accepted_policies else "",
    )
    AppointmentService.objects.bulk_create(
        AppointmentService(appointment=appt, service=s, name=s.name, duration_minutes=s.duration_minutes, price=s.price) for s in plan.services
    )
    if plan.deposit > 0:
        Payment.objects.create(
            appointment=appt, kind=Payment.Kind.DEPOSIT, amount=plan.deposit,
            status=Payment.Status.CONFIRMED if confirmed else Payment.Status.PENDING,
            paid_at=now if confirmed else None, description=f"Sinal {appt.code}",
            recorded_by=actor if getattr(actor, "is_authenticated", False) else None,
        )
    _log(appt, "criado", actor, source=source)
    return appt, raw_token


def _require(appt: Appointment, *statuses: str):
    if appt.status not in statuses:
        raise BusinessError(f"Ação indisponível para agendamento {appt.get_status_display().lower()}.", "invalid_status")


@transaction.atomic
def confirm_deposit(appt: Appointment, *, actor=None, method: str = "pix", now: datetime | None = None) -> Appointment:
    now = now or timezone.now()
    appt = Appointment.objects.select_for_update().get(pk=appt.pk)
    _require(appt, Appointment.Status.AWAITING_DEPOSIT, Appointment.Status.EXPIRED)
    if appt.status == Appointment.Status.EXPIRED:
        # Sinal chegou depois do prazo: só reativa se o horário ainda estiver livre.
        duration = int((appt.ends_at - appt.starts_at).total_seconds() // 60)
        buffer = int((appt.blocked_until - appt.ends_at).total_seconds() // 60)
        if not availability.is_slot_free(appt.professional, appt.starts_at, duration, buffer, exclude_appointment_id=appt.pk, now=now):
            raise BusinessError("O prazo venceu e o horário já foi ocupado. Remarque com a cliente.", "slot_taken")
    appt.status = Appointment.Status.CONFIRMED
    appt.deposit_due_at = None
    appt.save(update_fields=["status", "deposit_due_at", "updated_at"])
    pay = appt.payments.filter(kind=Payment.Kind.DEPOSIT).first()
    if pay:
        pay.status, pay.method, pay.paid_at = Payment.Status.CONFIRMED, method, now
        pay.save(update_fields=["status", "method", "paid_at", "updated_at"])
    else:
        Payment.objects.create(appointment=appt, kind=Payment.Kind.DEPOSIT, amount=appt.deposit_amount, method=method, status=Payment.Status.CONFIRMED, paid_at=now, description=f"Sinal {appt.code}")
    _log(appt, "sinal_confirmado", actor, method=method)
    return appt


@transaction.atomic
def cancel(appt: Appointment, *, actor=None, by_client: bool = False, reason: str = "", refund_deposit: bool = False) -> Appointment:
    appt = Appointment.objects.select_for_update().get(pk=appt.pk)
    _require(appt, *Appointment.ACTIVE)
    if by_client and appt.starts_at <= timezone.now():
        raise BusinessError("Este atendimento já começou. Fale com a Olívia pelo WhatsApp.", "too_late", 403)
    appt.status = Appointment.Status.CANCELLED
    appt.save(update_fields=["status", "updated_at"])
    for pay in appt.payments.filter(kind=Payment.Kind.DEPOSIT):
        if pay.status == Payment.Status.PENDING:
            pay.delete()
        elif pay.status == Payment.Status.CONFIRMED:
            # Política: sinal não reembolsável em desistência; a profissional pode devolver se o cancelamento for do estúdio.
            pay.status = Payment.Status.REFUNDED if (refund_deposit and not by_client) else Payment.Status.RETAINED
            pay.save(update_fields=["status", "updated_at"])
    _log(appt, "cancelado", actor, by_client=by_client, reason=reason, refund=refund_deposit and not by_client)
    return appt


@transaction.atomic
def reschedule(appt: Appointment, new_start: datetime, *, actor=None, by_client: bool = False, now: datetime | None = None) -> Appointment:
    now = now or timezone.now()
    Professional.objects.select_for_update().filter(pk=appt.professional_id).first()
    appt = Appointment.objects.select_for_update().get(pk=appt.pk)
    _require(appt, *Appointment.ACTIVE)
    if by_client:
        min_hours = business.get_int("reschedule_min_hours")
        if appt.starts_at - now < timedelta(hours=min_hours):
            raise BusinessError(f"Remarcações pelo site só com {min_hours} horas de antecedência. Fale com a Olívia pelo WhatsApp.", "reschedule_too_late", 403)
        if appt.reschedule_count >= business.get_int("max_reschedules"):
            raise BusinessError("Limite de remarcações atingido. Fale com a Olívia pelo WhatsApp.", "reschedule_limit", 403)
        earliest, last_day = availability.booking_window(now)
        if new_start < earliest or timezone.localtime(new_start).date() > last_day:
            raise BusinessError("Novo horário fora da janela de agendamento.", "outside_window")
    duration = int((appt.ends_at - appt.starts_at).total_seconds() // 60)
    buffer = int((appt.blocked_until - appt.ends_at).total_seconds() // 60)
    expire_overdue(now)
    if not availability.is_slot_free(appt.professional, new_start, duration, buffer, exclude_appointment_id=appt.pk, now=now):
        raise BusinessError("Este horário não está disponível.", "slot_taken")
    old = appt.starts_at
    appt.starts_at = new_start
    appt.ends_at = new_start + timedelta(minutes=duration)
    appt.blocked_until = appt.ends_at + timedelta(minutes=buffer)
    appt.reschedule_count += 1
    appt.save(update_fields=["starts_at", "ends_at", "blocked_until", "reschedule_count", "updated_at"])
    _log(appt, "remarcado", actor, by_client=by_client, de=old.isoformat(), para=new_start.isoformat())
    return appt


@transaction.atomic
def complete(appt: Appointment, *, actor=None, method: str | None = None, amount: Decimal | None = None, fee: Decimal = Decimal("0"), now: datetime | None = None) -> Appointment:
    now = now or timezone.now()
    appt = Appointment.objects.select_for_update().get(pk=appt.pk)
    _require(appt, Appointment.Status.CONFIRMED)
    appt.status = Appointment.Status.COMPLETED
    appt.save(update_fields=["status", "updated_at"])
    if method:
        paid_deposit = sum((p.amount for p in appt.payments.filter(kind=Payment.Kind.DEPOSIT, status=Payment.Status.CONFIRMED)), Decimal("0"))
        balance = amount if amount is not None else max(appt.total_price - paid_deposit, Decimal("0"))
        if balance > 0:
            Payment.objects.create(appointment=appt, kind=Payment.Kind.BALANCE, method=method, amount=balance, fee_amount=fee, status=Payment.Status.CONFIRMED, paid_at=now, description=f"Atendimento {appt.code}", recorded_by=actor if getattr(actor, "is_authenticated", False) else None)
    _log(appt, "concluido", actor, method=method)
    return appt


@transaction.atomic
def mark_no_show(appt: Appointment, *, actor=None) -> Appointment:
    appt = Appointment.objects.select_for_update().get(pk=appt.pk)
    _require(appt, Appointment.Status.CONFIRMED)
    appt.status = Appointment.Status.NO_SHOW
    appt.save(update_fields=["status", "updated_at"])
    appt.payments.filter(kind=Payment.Kind.DEPOSIT, status=Payment.Status.CONFIRMED).update(status=Payment.Status.RETAINED)
    _log(appt, "falta", actor)
    return appt
