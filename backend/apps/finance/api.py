from collections import Counter
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.clients.models import Client
from apps.core.exceptions import BusinessError
from apps.core.permissions import IsOwner
from apps.scheduling.models import Appointment, AppointmentService

from .models import Expense, ExpenseCategory, Payment, PaymentMethod

INCOME = [Payment.Status.CONFIRMED, Payment.Status.RETAINED]
MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]


def _start(d: date) -> datetime:
    return datetime.combine(d, time.min, tzinfo=timezone.get_current_timezone())


def month_range(raw: str | None) -> tuple[date, date]:
    try:
        y, m = (int(x) for x in raw.split("-")) if raw else (timezone.localdate().year, timezone.localdate().month)
        first = date(y, m, 1)
    except ValueError as e:
        raise BusinessError("Mês inválido (use AAAA-MM).", "invalid", 400) from e
    nxt = date(y + (m == 12), m % 12 + 1, 1)
    return first, nxt


def income_qs(first: date, nxt: date):
    return Payment.objects.filter(status__in=INCOME, paid_at__gte=_start(first), paid_at__lt=_start(nxt)).exclude(kind=Payment.Kind.REFUND)


class PaymentSerializer(serializers.ModelSerializer):
    fee = serializers.DecimalField(source="fee_amount", max_digits=10, decimal_places=2, min_value=0, required=False, coerce_to_string=False)
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"), coerce_to_string=False)
    paidAt = serializers.DateTimeField(source="paid_at", required=False)
    appointmentCode = serializers.CharField(source="appointment.code", read_only=True, default=None)
    client = serializers.CharField(source="appointment.client.name", read_only=True, default=None)

    class Meta:
        model = Payment
        fields = ["id", "kind", "method", "amount", "fee", "status", "description", "paidAt", "appointmentCode", "client"]
        read_only_fields = ["kind", "status"]

    def create(self, validated):
        validated.setdefault("paid_at", timezone.now())
        return Payment.objects.create(kind=Payment.Kind.OTHER, status=Payment.Status.CONFIRMED, recorded_by=self.context["request"].user, **validated)


class PaymentViewSet(viewsets.ModelViewSet):
    """Recebimentos. Sinais e pagamentos de atendimento nascem pelo fluxo da agenda; aqui entram receitas avulsas."""

    permission_classes = [IsOwner]
    serializer_class = PaymentSerializer
    pagination_class = None  # lista sempre limitada a um mês (?month=)
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        first, nxt = month_range(self.request.query_params.get("month"))
        return Payment.objects.select_related("appointment__client").filter(
            Q(paid_at__gte=_start(first), paid_at__lt=_start(nxt)) | Q(paid_at__isnull=True, created_at__gte=_start(first), created_at__lt=_start(nxt))
        )


class ExpenseSerializer(serializers.ModelSerializer):
    categoryId = serializers.PrimaryKeyRelatedField(source="category", queryset=ExpenseCategory.objects.all(), required=False)
    category = serializers.CharField(source="category.name", read_only=True)
    categoryName = serializers.CharField(write_only=True, required=False, max_length=60)
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"), coerce_to_string=False)
    paidAt = serializers.DateField(source="paid_at")

    class Meta:
        model = Expense
        fields = ["id", "categoryId", "category", "categoryName", "description", "amount", "method", "paidAt"]

    def validate(self, attrs):
        name = attrs.pop("categoryName", "").strip()
        if name and "category" not in attrs:
            attrs["category"], _ = ExpenseCategory.objects.get_or_create(name=name)
        if not self.instance and "category" not in attrs:
            raise serializers.ValidationError({"categoryId": "Escolha uma categoria."})
        return attrs


class ExpenseViewSet(viewsets.ModelViewSet):
    permission_classes = [IsOwner]
    serializer_class = ExpenseSerializer
    pagination_class = None  # lista sempre limitada a um mês (?month=)

    def get_queryset(self):
        first, nxt = month_range(self.request.query_params.get("month"))
        return Expense.objects.select_related("category").filter(paid_at__gte=first, paid_at__lt=nxt)


class ExpenseCategoryView(APIView):
    permission_classes = [IsOwner]

    def get(self, request):
        return Response([{"id": c.id, "name": c.name} for c in ExpenseCategory.objects.all()])


class FinanceSummaryView(APIView):
    permission_classes = [IsOwner]

    def get(self, request):
        first, nxt = month_range(request.query_params.get("month"))
        inc = income_qs(first, nxt)
        revenue = inc.aggregate(s=Sum("amount"))["s"] or Decimal("0")
        fees = inc.aggregate(s=Sum("fee_amount"))["s"] or Decimal("0")
        deposits = inc.filter(kind=Payment.Kind.DEPOSIT).aggregate(s=Sum("amount"))["s"] or Decimal("0")
        expenses = Expense.objects.filter(paid_at__gte=first, paid_at__lt=nxt).aggregate(s=Sum("amount"))["s"] or Decimal("0")
        pending = Payment.objects.filter(kind=Payment.Kind.DEPOSIT, status=Payment.Status.PENDING, appointment__status=Appointment.Status.AWAITING_DEPOSIT).aggregate(s=Sum("amount"), n=Count("id"))
        by_method = {m: Decimal("0") for m in PaymentMethod.values}
        for row in inc.values("method").annotate(s=Sum("amount")):
            by_method[row["method"]] = row["s"]
        weeks, d = [], first
        while d < nxt:
            end = min(d + timedelta(days=7), nxt)
            weeks.append({"label": f"{d.day:02d}–{(end - timedelta(days=1)).day:02d}", "value": float(income_qs(d, end).aggregate(s=Sum("amount"))["s"] or 0)})
            d = end
        return Response({
            "month": f"{MONTHS[first.month - 1]} {first.year}",
            "monthKey": first.strftime("%Y-%m"),
            "revenue": float(revenue),
            "fees": float(fees),
            "expenses": float(expenses),
            "deposits": float(deposits),
            "net": float(revenue - fees - expenses),
            "pendingDeposits": {"amount": float(pending["s"] or 0), "count": pending["n"]},
            "byMethod": [{"method": m, "label": PaymentMethod(m).label, "value": float(v)} for m, v in by_method.items() if v or m != PaymentMethod.OTHER],
            "weekly": weeks,
        })


class ReportsView(APIView):
    """Indicadores de um período (?from=AAAA-MM-DD&to=AAAA-MM-DD; padrão: últimos 6 meses)."""

    permission_classes = [IsOwner]

    def get(self, request):
        today = timezone.localdate()
        try:
            end = date.fromisoformat(request.query_params["to"]) if request.query_params.get("to") else today
            start = date.fromisoformat(request.query_params["from"]) if request.query_params.get("from") else date(today.year, today.month, 1) - timedelta(days=150)
        except ValueError as e:
            raise BusinessError("Datas inválidas.", "invalid", 400) from e
        start = start.replace(day=1)
        appts = Appointment.objects.filter(starts_at__gte=_start(start), starts_at__lt=_start(end + timedelta(days=1)))
        by_status = {row["status"]: row["n"] for row in appts.values("status").annotate(n=Count("id"))}
        done = by_status.get(Appointment.Status.COMPLETED, 0)
        no_show = by_status.get(Appointment.Status.NO_SHOW, 0)
        top = (
            AppointmentService.objects.filter(appointment__in=appts.filter(status=Appointment.Status.COMPLETED))
            .values("name").annotate(n=Count("id"), revenue=Sum("price")).order_by("-n")[:6]
        )
        monthly = (
            income_qs(start, end + timedelta(days=1)).annotate(m=TruncMonth("paid_at", tzinfo=timezone.get_current_timezone()))
            .values("m").annotate(s=Sum("amount")).order_by("m")
        )
        months_map = {row["m"].date().replace(day=1): float(row["s"]) for row in monthly}
        series, d = [], start
        while d <= end:
            series.append({"label": MONTHS[d.month - 1][:3], "key": d.strftime("%Y-%m"), "value": months_map.get(d, 0.0)})
            d = date(d.year + (d.month == 12), d.month % 12 + 1, 1)
        revenue = sum(m["value"] for m in series)
        served = appts.filter(status__in=[Appointment.Status.COMPLETED, Appointment.Status.CONFIRMED])
        hours = Counter(timezone.localtime(dt).hour for dt in served.values_list("starts_at", flat=True))
        visits = Counter(appts.filter(status=Appointment.Status.COMPLETED).values_list("client_id", flat=True))
        retained = Payment.objects.filter(status=Payment.Status.RETAINED, appointment__in=appts).aggregate(s=Sum("amount"))["s"] or 0
        return Response({
            "from": start.isoformat(), "to": end.isoformat(),
            "appointments": sum(by_status.values()),
            "completed": done,
            "noShows": no_show,
            "noShowRate": round(no_show / (done + no_show) * 100, 1) if (done + no_show) else 0,
            "cancelled": by_status.get(Appointment.Status.CANCELLED, 0),
            "averageTicket": round(revenue / done, 2) if done else 0,
            "revenue": revenue,
            "newClients": Client.objects.filter(created_at__gte=_start(start), created_at__lt=_start(end + timedelta(days=1))).count(),
            "byStatus": by_status,
            "topServices": [{"name": r["name"], "count": r["n"], "revenue": float(r["revenue"] or 0)} for r in top],
            "monthly": series,
            "peakHours": [{"label": f"{h:02d}h", "value": hours[h]} for h in sorted(hours)],
            "retainedDeposits": float(retained),
            "recurringRate": round(sum(1 for n in visits.values() if n >= 2) / len(visits) * 100, 1) if visits else 0,
        })
