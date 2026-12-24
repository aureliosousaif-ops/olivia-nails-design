from django.db.models import Count, Max, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import serializers, viewsets
from rest_framework.response import Response

from apps.core.permissions import IsTeam
from apps.finance.models import Payment
from apps.scheduling.models import Appointment

from .models import Client, format_phone, normalize_phone


class ClientSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(max_length=30)

    class Meta:
        model = Client
        fields = ["id", "name", "phone", "email", "birthday", "notes"]

    def validate_phone(self, value):
        try:
            e164 = normalize_phone(value)
        except ValueError as e:
            raise serializers.ValidationError(str(e)) from e
        if Client.objects.filter(phone=e164).exclude(pk=getattr(self.instance, "pk", None)).exists():
            raise serializers.ValidationError("Já existe uma cliente com este WhatsApp.")
        return e164

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["phone"] = format_phone(instance.phone)
        for key in ("visits", "noShows", "lastVisit", "spent"):
            if hasattr(instance, key):
                v = getattr(instance, key)
                data[key] = v.isoformat() if hasattr(v, "isoformat") else (float(v) if v is not None and key == "spent" else v)
        data["since"] = instance.created_at.date().isoformat()
        return data


def with_stats(qs):
    done = Appointment.Status.COMPLETED
    return qs.annotate(
        visits=Count("appointments", filter=Q(appointments__status=done), distinct=True),
        noShows=Count("appointments", filter=Q(appointments__status=Appointment.Status.NO_SHOW), distinct=True),
        lastVisit=Max("appointments__starts_at", filter=Q(appointments__status=done)),
    )


class ClientViewSet(viewsets.ModelViewSet):
    """Clientes. Sem exclusão pela API: pedidos de exclusão (LGPD) são tratados manualmente."""

    permission_classes = [IsTeam]
    serializer_class = ClientSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        qs = with_stats(Client.objects.filter(is_active=True))
        q = self.request.query_params.get("q", "").strip()
        if q:
            digits = "".join(c for c in q if c.isdigit())
            cond = Q(name__icontains=q) | Q(email__icontains=q)
            if digits:
                cond |= Q(phone__contains=digits)
            qs = qs.filter(cond)
        return qs.order_by("name")

    def retrieve(self, request, pk=None):
        c = get_object_or_404(self.get_queryset(), pk=pk)
        data = self.get_serializer(c).data
        spent = Payment.objects.filter(appointment__client=c, status__in=[Payment.Status.CONFIRMED, Payment.Status.RETAINED]).exclude(kind=Payment.Kind.REFUND).aggregate(s=Sum("amount"))["s"]
        data["spent"] = float(spent or 0)
        data["history"] = [
            {"id": a.id, "code": a.code, "startsAt": a.starts_at.isoformat(), "status": a.status, "total": float(a.total_price), "services": [i.name for i in a.items.all()]}
            for a in c.appointments.prefetch_related("items").order_by("-starts_at")[:50]
        ]
        return Response(data)
