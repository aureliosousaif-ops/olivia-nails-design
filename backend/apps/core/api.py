from datetime import datetime, time, timedelta
from decimal import Decimal, InvalidOperation

from django.db.models import Sum
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Payment
from apps.scheduling.api import appointment_payload, appointments_qs, scope_to_user
from apps.scheduling.models import Appointment

from . import business
from .exceptions import BusinessError
from .permissions import IsContentEditor, IsTeam

INT_KEYS = {"deposit_window_minutes": (15, 1440), "late_tolerance_minutes": (0, 120), "reschedule_min_hours": (0, 168), "min_notice_hours": (0, 72), "max_days_ahead": (7, 365), "slot_step_minutes": (10, 60), "max_reschedules": (0, 10)}
TEXT_KEYS = {"studio_name": 80, "whatsapp": 30, "instagram": 60, "email": 120, "address_line": 160, "address_district": 120, "address_reference": 200, "address_city": 80, "pix_key": 120, "policies_version": 20}


class PublicSettingsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        data = business.get_all()
        out = {k: data[k] for k in business.PUBLIC_KEYS}
        out["deposit_default"] = float(Decimal(str(out["deposit_default"])))
        return Response(out)


class SettingsView(APIView):
    permission_classes = [IsContentEditor]

    def get(self, request):
        return Response(business.get_all())

    def patch(self, request):
        if not request.user.is_owner:
            blocked = sorted(k for k in request.data if k not in business.CONTENT_KEYS)
            if blocked:
                raise BusinessError("Regras de agenda, sinal e chave PIX só podem ser alteradas pela proprietária.", "forbidden", 403)
        clean = {}
        for key, value in request.data.items():
            if key in INT_KEYS:
                lo, hi = INT_KEYS[key]
                try:
                    v = int(value)
                except (TypeError, ValueError):
                    raise BusinessError(f"'{key}' precisa ser um número inteiro.", "invalid", 400) from None
                if not lo <= v <= hi:
                    raise BusinessError(f"'{key}' deve ficar entre {lo} e {hi}.", "invalid", 400)
                clean[key] = v
            elif key in TEXT_KEYS:
                clean[key] = str(value or "").strip()[: TEXT_KEYS[key]]
            elif key == "deposit_default":
                try:
                    v = Decimal(str(value))
                except InvalidOperation:
                    raise BusinessError("Sinal inválido.", "invalid", 400) from None
                if v < 0 or v > 1000:
                    raise BusinessError("Sinal deve ficar entre 0 e 1000.", "invalid", 400)
                clean[key] = f"{v:.2f}"
            elif key == "online_booking_open":
                clean[key] = bool(value)
            else:
                raise BusinessError(f"Configuração desconhecida: {key}", "invalid", 400)
        return Response(business.update(clean))


class DashboardView(APIView):
    permission_classes = [IsTeam]

    def get(self, request):
        tz = timezone.get_current_timezone()
        today = timezone.localdate()
        start = datetime.combine(today, time.min, tzinfo=tz)
        week_start = start - timedelta(days=today.weekday())
        qs = scope_to_user(appointments_qs(), request.user)
        todays = qs.filter(starts_at__gte=start, starts_at__lt=start + timedelta(days=1)).exclude(status__in=[Appointment.Status.CANCELLED, Appointment.Status.EXPIRED])
        pending = qs.filter(status=Appointment.Status.AWAITING_DEPOSIT, deposit_due_at__gte=timezone.now()).order_by("deposit_due_at")
        week = qs.filter(starts_at__gte=week_start, starts_at__lt=week_start + timedelta(days=7))
        upcoming = qs.filter(starts_at__gte=timezone.now(), status__in=Appointment.ACTIVE).order_by("starts_at")[:6]
        data = {
            "today": today.isoformat(),
            "todayAppointments": [appointment_payload(a, panel=True) for a in todays],
            "pendingDeposits": [appointment_payload(a, panel=True) for a in pending[:10]],
            "pendingCount": pending.count(),
            "weekCount": week.exclude(status__in=[Appointment.Status.CANCELLED, Appointment.Status.EXPIRED]).count(),
            "weekByDay": [week.filter(starts_at__gte=week_start + timedelta(days=i), starts_at__lt=week_start + timedelta(days=i + 1)).exclude(status__in=[Appointment.Status.CANCELLED, Appointment.Status.EXPIRED]).count() for i in range(7)],
            "upcoming": [appointment_payload(a, panel=True) for a in upcoming],
            "monthRevenue": None,
        }
        if request.user.is_owner:
            month_start = datetime(today.year, today.month, 1, tzinfo=tz)
            rev = Payment.objects.filter(status__in=[Payment.Status.CONFIRMED, Payment.Status.RETAINED], paid_at__gte=month_start).exclude(kind=Payment.Kind.REFUND).aggregate(s=Sum("amount"))["s"]
            data["monthRevenue"] = float(rev or 0)
        return Response(data)
