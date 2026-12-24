"""Motor de disponibilidade.

Horário livre = jornada do dia (regra semanal ou exceção da data)
               − bloqueios (pontuais e recorrentes)
               − agendamentos ativos (cada um ocupa início → fim + intervalo).

O cálculo aqui é só uma sugestão para a cliente; a garantia contra conflito é
refeita dentro da transação em services.create_appointment / reschedule.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta

from django.db.models import Q
from django.utils import timezone

from apps.core import business

from .models import Appointment, AvailabilityException, AvailabilityRule, Professional, ScheduleBlock


@dataclass(frozen=True)
class Interval:
    start: datetime
    end: datetime

    def overlaps(self, other: Interval) -> bool:
        return self.start < other.end and other.start < self.end


def _tz():
    return timezone.get_current_timezone()


def local_dt(day: date, t) -> datetime:
    return datetime.combine(day, t, tzinfo=_tz())


def working_windows(professional: Professional, day: date) -> list[Interval]:
    """Jornada do dia. Exceção da data sempre vence a regra semanal."""
    exc = AvailabilityException.objects.filter(professional=professional, date=day).first()
    if exc:
        if exc.closed or not (exc.start_time and exc.end_time):
            return []
        return [Interval(local_dt(day, exc.start_time), local_dt(day, exc.end_time))]
    rules = AvailabilityRule.objects.filter(professional=professional, weekday=day.weekday())
    return [Interval(local_dt(day, r.start_time), local_dt(day, r.end_time)) for r in rules]


def _block_occurrences(block: ScheduleBlock, day: date) -> list[Interval]:
    start_local = timezone.localtime(block.starts_at, _tz())
    end_local = timezone.localtime(block.ends_at, _tz())
    if block.recurrence == ScheduleBlock.Recurrence.NONE:
        return [Interval(block.starts_at, block.ends_at)]
    first_day = start_local.date()
    if day < first_day or (block.until and day > block.until):
        return []
    if block.recurrence == ScheduleBlock.Recurrence.WEEKLY and day.weekday() != first_day.weekday():
        return []
    duration = end_local - start_local
    s = local_dt(day, start_local.timetz().replace(tzinfo=None))
    return [Interval(s, s + duration)]


def busy_intervals(professional: Professional, day: date, *, now: datetime | None = None, exclude_appointment_id: int | None = None) -> list[Interval]:
    now = now or timezone.now()
    day_start = local_dt(day, datetime.min.time())
    day_end = day_start + timedelta(days=1)

    busy: list[Interval] = []
    blocks = ScheduleBlock.objects.filter(professional=professional).filter(
        Q(recurrence=ScheduleBlock.Recurrence.NONE, starts_at__lt=day_end, ends_at__gt=day_start)
        | (~Q(recurrence=ScheduleBlock.Recurrence.NONE) & (Q(until__isnull=True) | Q(until__gte=day)))
    )
    for b in blocks:
        busy.extend(_block_occurrences(b, day))

    appts = Appointment.objects.filter(
        professional=professional, status__in=Appointment.ACTIVE, starts_at__lt=day_end, blocked_until__gt=day_start
    ).exclude(
        # Pedido aguardando sinal com prazo vencido não segura mais o horário.
        status=Appointment.Status.AWAITING_DEPOSIT, deposit_due_at__lt=now
    )
    if exclude_appointment_id:
        appts = appts.exclude(pk=exclude_appointment_id)
    busy.extend(Interval(a.starts_at, a.blocked_until) for a in appts)
    return busy


def booking_window(now: datetime) -> tuple[datetime, date]:
    earliest = now + timedelta(hours=business.get_int("min_notice_hours"))
    last_day = timezone.localtime(now, _tz()).date() + timedelta(days=business.get_int("max_days_ahead"))
    return earliest, last_day


def slots_for_day(
    professional: Professional,
    day: date,
    duration_minutes: int,
    buffer_minutes: int,
    *,
    now: datetime | None = None,
    exclude_appointment_id: int | None = None,
    enforce_notice: bool = True,
) -> list[dict]:
    """Grade do dia com disponibilidade: [{"time": "08:00", "starts_at": dt, "available": bool}]."""
    now = now or timezone.now()
    earliest, last_day = booking_window(now)
    if day > last_day and enforce_notice:
        return []
    step = timedelta(minutes=business.get_int("slot_step_minutes"))
    need = timedelta(minutes=duration_minutes)
    hold = timedelta(minutes=duration_minutes + buffer_minutes)
    busy = busy_intervals(professional, day, now=now, exclude_appointment_id=exclude_appointment_id)

    out = []
    for window in working_windows(professional, day):
        t = window.start
        while t + need <= window.end:
            candidate = Interval(t, t + hold)
            free = not any(candidate.overlaps(b) for b in busy)
            if enforce_notice and t < earliest:
                free = False
            out.append({"time": timezone.localtime(t, _tz()).strftime("%H:%M"), "starts_at": t, "available": free})
            t += step
    return out


def is_slot_free(professional: Professional, starts_at: datetime, duration_minutes: int, buffer_minutes: int, *, exclude_appointment_id: int | None = None, now: datetime | None = None) -> bool:
    """Verificação exata usada dentro da transação (não depende da grade)."""
    day = timezone.localtime(starts_at, _tz()).date()
    end = starts_at + timedelta(minutes=duration_minutes)
    if not any(w.start <= starts_at and end <= w.end for w in working_windows(professional, day)):
        return False
    hold = Interval(starts_at, end + timedelta(minutes=buffer_minutes))
    return not any(hold.overlaps(b) for b in busy_intervals(professional, day, now=now, exclude_appointment_id=exclude_appointment_id))


def available_days(professional: Professional, year: int, month: int, duration_minutes: int, buffer_minutes: int, *, now: datetime | None = None) -> list[date]:
    now = now or timezone.now()
    first = date(year, month, 1)
    nxt = date(year + (month == 12), month % 12 + 1, 1)
    days, d = [], first
    while d < nxt:
        if any(s["available"] for s in slots_for_day(professional, d, duration_minutes, buffer_minutes, now=now)):
            days.append(d)
        d += timedelta(days=1)
    return days
