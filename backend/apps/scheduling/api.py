from __future__ import annotations

import hmac
from datetime import date, datetime, time, timedelta

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.clients.models import format_phone
from apps.core import business
from apps.core.exceptions import BusinessError
from apps.core.permissions import AvailabilityThrottle, BookingThrottle, ContentWriteTeamRead, IsOwner, IsTeam, ManageThrottle
from apps.finance.models import Payment, PaymentMethod

from . import availability, services
from .models import Appointment, AvailabilityException, AvailabilityRule, Professional, ScheduleBlock

# ---------------------------------------------------------------- utilidades


def local(dt: datetime) -> datetime:
    return timezone.localtime(dt)


def combine(d: date, t: time) -> datetime:
    return datetime.combine(d, t, tzinfo=timezone.get_current_timezone())


def parse_ids(raw: str | None) -> list[int]:
    try:
        return [int(x) for x in (raw or "").split(",") if x.strip()][:10]
    except ValueError as e:
        raise BusinessError("Parâmetro services inválido.", "invalid", 400) from e


def parse_date(raw: str | None, field: str = "date") -> date:
    try:
        return date.fromisoformat(raw or "")
    except ValueError as e:
        raise BusinessError(f"Data inválida em '{field}' (use AAAA-MM-DD).", "invalid", 400) from e


def professional_payload(p: Professional) -> dict:
    return {
        "id": p.id,
        "name": p.display_name,
        "role": p.role_title,
        "bio": p.bio,
        "color": p.color,
        "photo": p.photo.url if p.photo else None,
        "serviceIds": [s.id for s in p.services.all()],
    }


def appointment_payload(a: Appointment, *, panel: bool = False) -> dict:
    s, e = local(a.starts_at), local(a.ends_at)
    deposit = next((p for p in a.payments.all() if p.kind == Payment.Kind.DEPOSIT), None)
    data = {
        "code": a.code,
        "status": a.status,
        "statusLabel": a.get_status_display(),
        "date": s.date().isoformat(),
        "start": s.strftime("%H:%M"),
        "end": e.strftime("%H:%M"),
        "startsAt": a.starts_at.isoformat(),
        "services": [{"name": i.name, "duration": i.duration_minutes, "price": float(i.price)} for i in a.items.all()],
        "professional": {"id": a.professional_id, "name": a.professional.display_name, "color": a.professional.color},
        "total": float(a.total_price),
        "priceFrom": a.price_is_from,
        "deposit": float(a.deposit_amount),
        "depositStatus": deposit.status if deposit else None,
        "depositDueAt": a.deposit_due_at.isoformat() if a.deposit_due_at else None,
        "needsRemoval": a.needs_removal,
    }
    if panel:
        data.update(
            id=a.id,
            client={"id": a.client_id, "name": a.client.name, "phone": format_phone(a.client.phone), "email": a.client.email},
            clientNotes=a.client_notes,
            internalNotes=a.internal_notes,
            source=a.source,
            rescheduleCount=a.reschedule_count,
            serviceIds=[i.service_id for i in a.items.all() if i.service_id],
            payments=[
                {"id": p.id, "kind": p.kind, "method": p.method, "amount": float(p.amount), "fee": float(p.fee_amount), "status": p.status, "paidAt": p.paid_at.isoformat() if p.paid_at else None}
                for p in a.payments.all()
            ],
        )
    else:
        data["clientName"] = a.client.name.split(" ")[0]
    return data


def appointments_qs():
    return Appointment.objects.select_related("client", "professional").prefetch_related("items", "payments")


# ---------------------------------------------------------------- público


class PublicProfessionalsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        qs = Professional.objects.filter(is_active=True, accepts_online=True).prefetch_related("services")
        return Response([professional_payload(p) for p in qs])


def _plan_and_professional(request, *, online=True):
    plan = services.build_plan(parse_ids(request.query_params.get("services")), request.query_params.get("removal") == "1", online=online)
    prof_id = request.query_params.get("professional")
    if online:
        prof = services.pick_professional(plan, int(prof_id) if prof_id and prof_id.isdigit() else None)
    else:
        prof = get_object_or_404(Professional, pk=prof_id) if prof_id else services.pick_professional(plan, None)
    return plan, prof


class AvailabilityDaysView(APIView):
    """Dias do mês com pelo menos um horário livre. ?services=1,2&professional=&month=AAAA-MM"""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [AvailabilityThrottle]

    def get(self, request):
        plan, prof = _plan_and_professional(request)
        try:
            year, month = (int(x) for x in request.query_params.get("month", "").split("-"))
            date(year, month, 1)
        except ValueError as e:
            raise BusinessError("Mês inválido (use AAAA-MM).", "invalid", 400) from e
        days = availability.available_days(prof, year, month, plan.duration, plan.buffer)
        _, last_day = availability.booking_window(timezone.now())
        return Response({"professionalId": prof.id, "days": [d.isoformat() for d in days], "lastDay": last_day.isoformat()})


class AvailabilitySlotsView(APIView):
    """Horários de um dia. ?services=1,2&professional=&date=AAAA-MM-DD"""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [AvailabilityThrottle]

    def get(self, request):
        plan, prof = _plan_and_professional(request)
        day = parse_date(request.query_params.get("date"))
        slots = availability.slots_for_day(prof, day, plan.duration, plan.buffer)
        return Response({
            "professionalId": prof.id,
            "date": day.isoformat(),
            "duration": plan.duration,
            "total": float(plan.total),
            "priceFrom": plan.price_is_from,
            "deposit": float(plan.deposit),
            "slots": [{"time": s["time"], "available": s["available"]} for s in slots],
        })


class BookingSerializer(serializers.Serializer):
    serviceIds = serializers.ListField(child=serializers.IntegerField(min_value=1), min_length=1, max_length=10)
    professionalId = serializers.IntegerField(required=False, allow_null=True)
    date = serializers.DateField()
    time = serializers.TimeField(format="%H:%M")
    name = serializers.CharField(min_length=2, max_length=120)
    phone = serializers.CharField(max_length=30)
    email = serializers.EmailField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    needsRemoval = serializers.BooleanField(default=False)
    acceptedPolicies = serializers.BooleanField()
    website = serializers.CharField(required=False, allow_blank=True)  # honeypot anti-robô


def booking_response(appt: Appointment, token: str | None = None) -> dict:
    data = appointment_payload(appt)
    data["pixKey"] = business.get("pix_key") or None
    data["whatsapp"] = business.get("whatsapp") or None
    if token:
        data["manageToken"] = token
    return data


class PublicBookingView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [BookingThrottle]

    def post(self, request):
        s = BookingSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        v = s.validated_data
        if v.get("website"):
            raise BusinessError("Não foi possível concluir o pedido.", "rejected", 400)
        appt, token = services.create_appointment(
            name=v["name"], phone=v["phone"], email=v.get("email", ""), service_ids=v["serviceIds"],
            professional_id=v.get("professionalId"), starts_at=combine(v["date"], v["time"]),
            needs_removal=v["needsRemoval"], notes=v.get("notes", ""), accepted_policies=v["acceptedPolicies"],
        )
        appt = appointments_qs().get(pk=appt.pk)
        return Response(booking_response(appt, token), status=status.HTTP_201_CREATED)


class ManageSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=12)
    token = serializers.CharField(max_length=64)
    date = serializers.DateField(required=False)
    time = serializers.TimeField(required=False)


def _authorized_appointment(data) -> Appointment:
    appt = appointments_qs().filter(code=data["code"].strip().upper()).first()
    expected = appt.manage_token_hash if appt else services.hash_token("x")
    if not appt or not hmac.compare_digest(expected, services.hash_token(data["token"])):
        raise BusinessError("Agendamento não encontrado ou link inválido.", "not_found", 404)
    return appt


class PublicManageView(APIView):
    """Cliente consulta, cancela ou remarca pelo link (código + token, enviados no corpo, nunca na URL)."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ManageThrottle]

    def post(self, request, op: str):
        if op not in ("lookup", "cancel", "reschedule"):
            raise BusinessError("Operação inválida.", "not_found", 404)
        s = ManageSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        appt = _authorized_appointment(s.validated_data)
        if op == "cancel":
            services.cancel(appt, by_client=True, reason="Cancelado pela cliente")
        elif op == "reschedule":
            d, t = s.validated_data.get("date"), s.validated_data.get("time")
            if not (d and t):
                raise BusinessError("Informe a nova data e horário.", "invalid", 400)
            services.reschedule(appt, combine(d, t), by_client=True)
        appt = appointments_qs().get(pk=appt.pk)
        data = booking_response(appt)
        hours = business.get_int("reschedule_min_hours")
        active = appt.status in Appointment.ACTIVE
        data["canChange"] = active and appt.starts_at - timezone.now() >= timedelta(hours=hours) and appt.reschedule_count < business.get_int("max_reschedules")
        data["canCancel"] = active and appt.starts_at > timezone.now()
        data["rescheduleMinHours"] = hours
        data["serviceIds"] = [i.service_id for i in appt.items.all() if i.service_id]
        return Response(data)


# ---------------------------------------------------------------- painel


class PanelAppointmentCreateSerializer(serializers.Serializer):
    serviceIds = serializers.ListField(child=serializers.IntegerField(min_value=1), min_length=1, max_length=10)
    professionalId = serializers.IntegerField(required=False, allow_null=True)
    date = serializers.DateField()
    time = serializers.TimeField()
    name = serializers.CharField(min_length=2, max_length=120)
    phone = serializers.CharField(max_length=30)
    email = serializers.EmailField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    needsRemoval = serializers.BooleanField(default=False)
    depositPaid = serializers.BooleanField(default=False)


class ActionSerializer(serializers.Serializer):
    method = serializers.ChoiceField(choices=PaymentMethod.choices, required=False)
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, required=False)
    fee = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, required=False)
    date = serializers.DateField(required=False)
    time = serializers.TimeField(required=False)
    reason = serializers.CharField(required=False, allow_blank=True, max_length=300)
    refundDeposit = serializers.BooleanField(default=False)
    internalNotes = serializers.CharField(required=False, allow_blank=True, max_length=2000)


def scope_to_user(qs, user):
    """Profissional vê só a própria agenda; proprietária e recepção veem tudo."""
    if user.is_owner or user.role == "recepcao":
        return qs
    return qs.filter(professional__user=user)


class AppointmentViewSet(viewsets.GenericViewSet):
    permission_classes = [IsTeam]

    def get_queryset(self):
        return scope_to_user(appointments_qs(), self.request.user)

    def list(self, request):
        qs = self.get_queryset()
        p = request.query_params
        if p.get("from"):
            qs = qs.filter(starts_at__gte=combine(parse_date(p["from"], "from"), time.min))
        if p.get("to"):
            qs = qs.filter(starts_at__lt=combine(parse_date(p["to"], "to") + timedelta(days=1), time.min))
        if p.get("status"):
            qs = qs.filter(status__in=p["status"].split(","))
        if p.get("professional"):
            qs = qs.filter(professional_id=p["professional"])
        if p.get("client"):
            qs = qs.filter(client_id=p["client"])
        if p.get("q"):
            q = p["q"].strip()
            qs = qs.filter(Q(client__name__icontains=q) | Q(code__icontains=q) | Q(client__phone__icontains="".join(c for c in q if c.isdigit()) or q))
        order = "-starts_at" if p.get("order") == "desc" else "starts_at"
        page = self.paginate_queryset(qs.order_by(order))
        return self.get_paginated_response([appointment_payload(a, panel=True) for a in page])

    def retrieve(self, request, pk=None):
        a = get_object_or_404(self.get_queryset(), pk=pk)
        data = appointment_payload(a, panel=True)
        data["events"] = [{"type": e.type, "at": e.created_at.isoformat(), "actor": str(e.actor) if e.actor else None, "data": e.data} for e in a.events.select_related("actor")]
        return Response(data)

    def create(self, request):
        s = PanelAppointmentCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        v = s.validated_data
        prof_id = v.get("professionalId")
        if not request.user.is_owner and request.user.role == "profissional":
            prof_id = getattr(getattr(request.user, "professional", None), "id", None)
        appt, _ = services.create_appointment(
            name=v["name"], phone=v["phone"], email=v.get("email", ""), service_ids=v["serviceIds"], professional_id=prof_id,
            starts_at=combine(v["date"], v["time"]), needs_removal=v["needsRemoval"], notes=v.get("notes", ""),
            accepted_policies=False, source=Appointment.Source.PANEL, confirmed=v["depositPaid"], actor=request.user,
        )
        return Response(appointment_payload(appointments_qs().get(pk=appt.pk), panel=True), status=status.HTTP_201_CREATED)

    def _act(self, request, pk, fn):
        a = get_object_or_404(self.get_queryset(), pk=pk)
        s = ActionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        fn(a, s.validated_data)
        return Response(appointment_payload(appointments_qs().get(pk=a.pk), panel=True))

    @action(detail=True, methods=["post"], url_path="confirm-deposit")
    def confirm_deposit(self, request, pk=None):
        return self._act(request, pk, lambda a, v: services.confirm_deposit(a, actor=request.user, method=v.get("method", "pix")))

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        return self._act(request, pk, lambda a, v: services.cancel(a, actor=request.user, reason=v.get("reason", ""), refund_deposit=v["refundDeposit"]))

    @action(detail=True, methods=["post"])
    def reschedule(self, request, pk=None):
        def run(a, v):
            if not (v.get("date") and v.get("time")):
                raise BusinessError("Informe a nova data e horário.", "invalid", 400)
            services.reschedule(a, combine(v["date"], v["time"]), actor=request.user)
        return self._act(request, pk, run)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        from decimal import Decimal
        return self._act(request, pk, lambda a, v: services.complete(a, actor=request.user, method=v.get("method"), amount=v.get("amount"), fee=v.get("fee") or Decimal("0")))

    @action(detail=True, methods=["post"], url_path="no-show")
    def no_show(self, request, pk=None):
        return self._act(request, pk, lambda a, v: services.mark_no_show(a, actor=request.user))

    @action(detail=True, methods=["post"])
    def notes(self, request, pk=None):
        def run(a, v):
            a.internal_notes = v.get("internalNotes", "")
            a.save(update_fields=["internal_notes", "updated_at"])
        return self._act(request, pk, run)


class PanelSlotsView(APIView):
    """Horários para o painel: sem antecedência mínima e aceitando serviços não agendáveis online."""

    permission_classes = [IsTeam]

    def get(self, request):
        plan, prof = _plan_and_professional(request, online=False)
        day = parse_date(request.query_params.get("date"))
        exclude = request.query_params.get("exclude")
        slots = availability.slots_for_day(prof, day, plan.duration, plan.buffer, enforce_notice=False, exclude_appointment_id=int(exclude) if exclude and exclude.isdigit() else None)
        now = timezone.now()
        return Response({"professionalId": prof.id, "date": day.isoformat(), "duration": plan.duration, "total": float(plan.total),
                         "slots": [{"time": s["time"], "available": s["available"] and s["starts_at"] > now} for s in slots]})


class CalendarView(APIView):
    """Agenda de um intervalo: jornada por dia, agendamentos e bloqueios já expandidos."""

    permission_classes = [IsTeam]

    def get(self, request):
        start = parse_date(request.query_params.get("from"), "from")
        end = parse_date(request.query_params.get("to"), "to")
        if (end - start).days > 42 or end < start:
            raise BusinessError("Intervalo máximo de 6 semanas.", "invalid", 400)
        profs = Professional.objects.filter(is_active=True)
        if not request.user.is_owner and request.user.role == "profissional":
            profs = profs.filter(user=request.user)
        prof_id = request.query_params.get("professional")
        if prof_id:
            profs = profs.filter(pk=prof_id)
        days, blocks = [], []
        d = start
        while d <= end:
            for p in profs:
                windows = availability.working_windows(p, d)
                days.append({"date": d.isoformat(), "professionalId": p.id, "hours": [[local(w.start).strftime("%H:%M"), local(w.end).strftime("%H:%M")] for w in windows]})
                day_start = combine(d, time.min)
                day_end = day_start + timedelta(days=1)
                qs = ScheduleBlock.objects.filter(professional=p).filter(
                    Q(recurrence="none", starts_at__lt=day_end, ends_at__gt=day_start) | (~Q(recurrence="none") & (Q(until__isnull=True) | Q(until__gte=d)))
                )
                for b in qs:
                    for occ in availability._block_occurrences(b, d):
                        # Recorta ao dia: bloqueios de vários dias (férias) aparecem em cada dia.
                        s, e = max(occ.start, day_start), min(occ.end, day_end)
                        if s < e:
                            end_label = "23:59" if e >= day_end else local(e).strftime("%H:%M")
                            blocks.append({"id": b.id, "professionalId": p.id, "date": d.isoformat(), "start": local(s).strftime("%H:%M"), "end": end_label, "reason": b.reason, "recurrence": b.recurrence})
            d += timedelta(days=1)
        appts = scope_to_user(appointments_qs(), request.user).filter(
            professional__in=profs, starts_at__gte=combine(start, time.min), starts_at__lt=combine(end + timedelta(days=1), time.min)
        ).exclude(status__in=[Appointment.Status.CANCELLED, Appointment.Status.EXPIRED])
        return Response({"days": days, "blocks": blocks, "appointments": [appointment_payload(a, panel=True) for a in appts]})


class BlockSerializer(serializers.ModelSerializer):
    professionalId = serializers.PrimaryKeyRelatedField(source="professional", queryset=Professional.objects.all())
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at")

    class Meta:
        model = ScheduleBlock
        fields = ["id", "professionalId", "startsAt", "endsAt", "recurrence", "until", "reason"]

    def validate(self, attrs):
        s = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        e = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if s and e and e <= s:
            raise serializers.ValidationError({"endsAt": "O fim precisa ser depois do início."})
        return attrs


class BlockViewSet(viewsets.ModelViewSet):
    permission_classes = [IsTeam]
    serializer_class = BlockSerializer
    pagination_class = None

    def get_queryset(self):
        qs = ScheduleBlock.objects.all()
        u = self.request.user
        if not u.is_owner and u.role == "profissional":
            qs = qs.filter(professional__user=u)
        return qs

    def perform_create(self, serializer):
        u = self.request.user
        if not u.is_owner and u.role == "profissional" and serializer.validated_data["professional"].user_id != u.id:
            raise BusinessError("Você só pode bloquear a própria agenda.", "forbidden", 403)
        serializer.save()


class RuleSerializer(serializers.Serializer):
    weekday = serializers.IntegerField(min_value=0, max_value=6)
    start = serializers.TimeField(format="%H:%M")
    end = serializers.TimeField(format="%H:%M")

    def validate(self, attrs):
        if attrs["end"] <= attrs["start"]:
            raise serializers.ValidationError({"end": "O fim precisa ser depois do início."})
        return attrs


class ExceptionSerializer(serializers.ModelSerializer):
    start = serializers.TimeField(source="start_time", required=False, allow_null=True, format="%H:%M")
    end = serializers.TimeField(source="end_time", required=False, allow_null=True, format="%H:%M")

    class Meta:
        model = AvailabilityException
        fields = ["id", "date", "closed", "start", "end", "reason"]

    def validate(self, attrs):
        if not attrs.get("closed") and not (attrs.get("start_time") and attrs.get("end_time")):
            raise serializers.ValidationError({"start": "Informe o horário ou marque como fechado."})
        if attrs.get("start_time") and attrs.get("end_time") and attrs["end_time"] <= attrs["start_time"]:
            raise serializers.ValidationError({"end": "O fim precisa ser depois do início."})
        return attrs


class ProfessionalViewSet(viewsets.GenericViewSet):
    permission_classes = [ContentWriteTeamRead]
    queryset = Professional.objects.prefetch_related("services", "rules", "exceptions")

    def _payload(self, p):
        data = professional_payload(p)
        data.update(
            active=p.is_active, acceptsOnline=p.accepts_online, userEmail=p.user.email if p.user else None,
            rules=[{"weekday": r.weekday, "start": r.start_time.strftime("%H:%M"), "end": r.end_time.strftime("%H:%M")} for r in p.rules.all()],
            exceptions=ExceptionSerializer(p.exceptions.filter(date__gte=timezone.localdate()), many=True).data,
        )
        return data

    def list(self, request):
        return Response([self._payload(p) for p in self.get_queryset()])

    def partial_update(self, request, pk=None):
        p = get_object_or_404(self.get_queryset(), pk=pk)
        d = request.data
        if not request.user.is_owner and ("active" in d or "acceptsOnline" in d):
            raise BusinessError("Ativar a profissional ou a agenda online é decisão da proprietária.", "forbidden", 403)
        for field, key, maxlen in (("display_name", "name", 80), ("role_title", "role", 80), ("bio", "bio", 2000)):
            if key in d:
                setattr(p, field, str(d[key])[:maxlen])
        if "color" in d and isinstance(d["color"], str) and len(d["color"]) == 7 and d["color"].startswith("#"):
            p.color = d["color"]
        if "active" in d:
            p.is_active = bool(d["active"])
        if "acceptsOnline" in d:
            p.accepts_online = bool(d["acceptsOnline"])
        p.save()
        if "serviceIds" in d and isinstance(d["serviceIds"], list):
            p.services.set([int(i) for i in d["serviceIds"] if str(i).isdigit()])
        return Response(self._payload(self.get_queryset().get(pk=p.pk)))

    @action(detail=True, methods=["put"], permission_classes=[IsOwner])
    def rules(self, request, pk=None):
        p = get_object_or_404(Professional, pk=pk)
        s = RuleSerializer(data=request.data, many=True)
        s.is_valid(raise_exception=True)
        AvailabilityRule.objects.filter(professional=p).delete()
        AvailabilityRule.objects.bulk_create(AvailabilityRule(professional=p, weekday=r["weekday"], start_time=r["start"], end_time=r["end"]) for r in s.validated_data)
        return Response(self._payload(self.get_queryset().get(pk=p.pk)))

    @action(detail=True, methods=["post"], permission_classes=[IsOwner])
    def exceptions(self, request, pk=None):
        p = get_object_or_404(Professional, pk=pk)
        s = ExceptionSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        AvailabilityException.objects.update_or_create(professional=p, date=s.validated_data["date"], defaults={k: v for k, v in s.validated_data.items() if k != "date"})
        return Response(self._payload(self.get_queryset().get(pk=p.pk)), status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"exceptions/(?P<exc_id>\d+)", permission_classes=[IsOwner])
    def delete_exception(self, request, pk=None, exc_id=None):
        AvailabilityException.objects.filter(professional_id=pk, pk=exc_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
